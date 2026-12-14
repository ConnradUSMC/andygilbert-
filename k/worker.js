// Runs the Kokoro voice model on this device. Every file comes from this app;
// requests the library makes to Hugging Face are answered from the local copies.
// The library keeps what it loads in the browser's Cache Storage, so the next start works offline.
const BASE = new URL('./', import.meta.url).href;
const HF = 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/';
// The model comes in three gzip-compressed parts (63 MB instead of 92 MB), downloaded at the same time.
// The uncompressed parts (m0.bin...) stay on the site for browsers without DecompressionStream.
const SHARDS = [['model/m0.bin', 31000000, 22339950], ['model/m1.bin', 31000000, 18831471], ['model/m2.bin', 30361116, 21879081]];
const MODEL_BYTES = 92361116;
const GZ = typeof DecompressionStream === 'function';
const realFetch = self.fetch.bind(self);
const post = (m, t) => self.postMessage(m, t || []);
const params = new URL(import.meta.url).searchParams;

// a response body as a stream of the original bytes, whether or not the server already undid the gzip
async function unzipped(r) {
  const rd = r.body.getReader();
  const first = await rd.read();
  const rest = new ReadableStream({
    start(c) { if (!first.done) c.enqueue(first.value); },
    async pull(c) { const { done, value } = await rd.read(); if (done) c.close(); else c.enqueue(value); },
    cancel(e) { return rd.cancel(e); }
  });
  const v = first.value;
  return v && v[0] === 0x1f && v[1] === 0x8b ? rest.pipeThrough(new DecompressionStream('gzip')) : rest;
}

async function fetchModel() {
  const out = new Uint8Array(MODEL_BYTES);
  const total = GZ ? SHARDS.reduce((a, s) => a + s[2], 0) : MODEL_BYTES;
  const got = SHARDS.map(() => 0);
  let last = 0;
  const report = () => { const now = Date.now(); if (now - last > 150) { last = now; post({ type: 'progress', loaded: got.reduce((a, b) => a + b, 0), total }); } };
  let start = 0;
  await Promise.all(SHARDS.map(([file, size, gzSize], i) => {
    const off0 = start; start += size;
    return (async () => {
      const r = await realFetch(BASE + file + (GZ ? '.gz' : ''));
      if (!r.ok) throw new Error('Could not download the voice model (' + r.status + ').');
      // count downloaded (compressed) bytes for the progress bar
      const counted = r.body.pipeThrough(new TransformStream({ transform(ch, c) { got[i] = Math.min(got[i] + ch.length, GZ ? gzSize : size); report(); c.enqueue(ch); } }));
      const body = GZ ? await unzipped(new Response(counted)) : counted;
      const rd = body.getReader();
      let off = off0;
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        if (off + value.length > off0 + size) throw new Error('The voice model download was damaged. Try again.');
        out.set(value, off); off += value.length;
      }
      if (off !== off0 + size) throw new Error('The voice model download was incomplete. Try again.');
      got[i] = GZ ? gzSize : size;
    })();
  }));
  post({ type: 'progress', loaded: total, total });
  return out;
}

// the speech engine's WebAssembly, from the compressed copy when the browser can unzip it
async function engineBinary() {
  if (!GZ) return null;
  try {
    const r = await realFetch(BASE + 'ort.wasm.gz');
    if (!r.ok) return null;
    return await new Response(await unzipped(r)).arrayBuffer();
  } catch { return null; }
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
    const bin = await engineBinary();
    if (bin) env.wasmBinary = bin;
    // Several processor cores when the page is cross-origin isolated (the app's service worker turns that on).
    // ?nt=1 forces one core: the page asks for that if the multi-core start ever fails on a device.
    const cores = navigator.hardwareConcurrency || 4;
    const threads = params.get('nt') === '1' || !self.crossOriginIsolated ? 1 : Math.max(1, Math.min(cores, 5));
    env.numThreads = threads;
    post({ type: 'stage', threads });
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
