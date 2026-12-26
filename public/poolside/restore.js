/* Recover the original, full-precision PLY from the lossless Poolside archive.
   No model data is requested until restorePoolside() is called. */
(() => {
  'use strict';
  const length = 156933265;
  const expected = '313ae3e1ab5767f64613893ebc36f24e8adb308b0ea2251211fbf9d0918c2ab5';
  const stride = 68;
  const columns = Math.ceil(length / stride);

  async function digest(bytes) {
    const hash = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, '0')).join('');
  }

  async function get(base, name) {
    let response;
    try {
      response = await fetch(new URL(name, base));
    } catch {
      throw new Error('Cannot reach the model archive. Check your connection and retry.');
    }
    if (!response.ok) throw new Error(`Could not load ${name} (HTTP ${response.status}).`);
    return response;
  }

  window.restorePoolside = async (baseUrl, progress = () => {}) => {
    if (!window.DecompressionStream || !window.crypto?.subtle) {
      throw new Error('Open the HTTPS demo in a recent browser, or use the Python restore tool.');
    }
    const base = new URL(baseUrl, document.baseURI);
    progress(0, 'Checking model archive');
    const manifest = await (await get(base, 'manifest.json')).json().catch(() => null);
    if (manifest?.format !== 'poolside-shuffle68-zlib-v1' ||
        manifest.bytes !== length || manifest.sha256?.['Poolside.ply'] !== expected ||
        !Array.isArray(manifest.parts) || !manifest.parts.length ||
        !manifest.parts.every((p, i) => p?.name === `poolside-${String(i).padStart(4, '0')}.bin` &&
          Number.isInteger(p.bytes) && p.bytes > 0 && p.bytes <= 67108864)) {
      throw new Error('The archive manifest does not match Poolside. Reload the page and retry.');
    }
    const total = manifest.parts.reduce((sum, part) => sum + part.bytes, 0);
    let index = 0, received = 0;
    const source = new ReadableStream({
      async pull(controller) {
        const part = manifest.parts[index++];
        const response = await get(base, part.name);
        const bytes = new Uint8Array(part.bytes);
        const reader = response.body.getReader();
        let used = 0;
        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          if (used + value.length > bytes.length) {
            await reader.cancel();
            throw new Error(`Unexpected data in ${part.name}. Please retry.`);
          }
          bytes.set(value, used);
          used += value.length;
          const fraction = (received + used) / total;
          progress(0.92 * fraction, `Downloading model · ${Math.round(fraction * 100)}%`);
        }
        if (used !== bytes.length || await digest(bytes) !== part.sha256) {
          throw new Error(`Failed to verify ${part.name}. Please retry.`);
        }
        received += used;
        controller.enqueue(bytes);
        if (index === manifest.parts.length) controller.close();
      },
    });

    // Each inflated row holds a single byte position from every 68-byte record.
    // Scatter directly into the PLY buffer to avoid holding a second 157 MB array.
    const output = new Uint8Array(columns * stride);
    let offset = 0, lastYield = performance.now();
    await source.pipeThrough(new DecompressionStream('deflate')).pipeTo(new WritableStream({
      write(chunk) {
        if (offset + chunk.length > output.length) throw new Error('Invalid model archive size.');
        let i = 0;
        while (i < chunk.length) {
          const column = offset % columns;
          let target = column * stride + Math.floor(offset / columns);
          const n = Math.min(chunk.length - i, columns - column);
          const end = i + n;
          while (i < end) {
            output[target] = chunk[i++];
            target += stride;
          }
          offset += n;
        }
        if (performance.now() - lastYield > 16) {
          lastYield = performance.now();
          return new Promise(resolve => setTimeout(resolve, 0));
        }
      },
    }));
    progress(0.96, 'Verifying Poolside.ply');
    const ply = output.subarray(0, length);
    if (offset !== output.length || await digest(ply) !== expected) {
      throw new Error('The restored model failed its SHA-256 check. Please retry.');
    }
    const blob = new Blob([ply], { type: 'application/octet-stream' });
    progress(1, 'Poolside.ply is ready');
    return blob;
  };
})();
