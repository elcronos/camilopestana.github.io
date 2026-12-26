/* Build the exact full-resolution Poolside viewer in a worker. The input is
   the verified PLY Blob returned by restorePoolside(). No model is fetched here. */
(() => {
  'use strict';
  if (typeof document !== 'undefined') {
    const url = document.currentScript.src;
    window.buildPoolsideHTML = (ply, progress = () => {}) => new Promise((resolve, reject) => {
      if (ply?.size !== 156933265) throw new Error('Restore the full Poolside PLY first.');
      const worker = new Worker(url);
      worker.onmessage = ({data}) => {
        if (data.progress !== undefined) return progress(data.progress, data.label);
        worker.terminate();
        if (data.error) reject(new Error(data.error));
        else resolve(data.blob);
      };
      worker.onerror = () => {
        worker.terminate();
        reject(new Error('Cannot build the offline viewer. Try a desktop browser.'));
      };
      worker.postMessage(ply);
    });
    return;
  }

  const count = 2307836;
  const f = Math.fround;
  const notify = (progress, label) => self.postMessage({progress, label});
  const hash = 'ef9dae2268425ef9fb136b9d27a1f7a464810755cbabd4d2c672b3d04047ee0b';
  const format = new TextEncoder();
  const open = format.encode('<script type="application/octet-stream" class="block">');
  const close = format.encode('</script>\n');

  // Reproduce NumPy float32 arithmetic and rounding to the nearest even integer.
  function round(value) {
    const n = Math.floor(value);
    return n + Number(value - n > 0.5 || (value - n === 0.5 && (n & 1)));
  }

  // Stable radix sort by positive float32 distance, then by the angular tile.
  function orderOf(p, tiles) {
    const distances = new Float32Array(count);
    const keys = new Uint32Array(distances.buffer);
    let order = new Uint32Array(count), tmp = new Uint32Array(count);
    const cursor = new Uint32Array(65536);
    for (let i = 0, j = 0; i < count; i++, j += 17) {
      const x = f(p[j] - f(-0.056)), y = f(p[j + 1] - f(-0.012)), z = f(p[j + 2] - f(-0.041));
      distances[i] = Math.sqrt(f(f(f(x*x) + f(y*y)) + f(z*z)));
      order[i] = i;
    }
    for (const [values, shift] of [[keys, 0], [keys, 16], [tiles, 0]]) {
      cursor.fill(0);
      for (let i = 0; i < count; i++) cursor[(values[i] >>> shift) & 65535]++;
      for (let i = 0, sum = 0; i < cursor.length; i++) {
        const n = cursor[i];
        cursor[i] = sum;
        sum += n;
      }
      for (const i of order) tmp[cursor[(values[i] >>> shift) & 65535]++] = i;
      [order, tmp] = [tmp, order];
    }
    return order;
  }

  function encode(bytes) {
    if (bytes.toBase64) return bytes.toBase64();
    let text = '';
    for (let i = 0; i < bytes.length; i += 8192) {
      text += String.fromCharCode(...bytes.subarray(i, i + 8192));
    }
    return btoa(text);
  }

  async function restore(blob) {
    notify(0, 'Loading viewer template');
    const response = await fetch(new URL('poolside-viewer.bin', self.location.href));
    if (!response.ok) throw new Error('The viewer template is unavailable. Please retry.');
    // zlib-compressed header (prefix length, suffix length, low log scale, step),
    // original tile IDs, quantised opacity, and the HTML before and after the data.
    // Storing the IDs and opacity avoids platform differences in atan2 and exp.
    const asset = await new Response(response.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
    if (asset.byteLength !== 6951588) throw new Error('Unexpected viewer template.');
    const [prefix, suffix] = new Uint32Array(asset, 0, 2);
    const [low, step] = new Float32Array(asset, 8, 2);
    const tiles = new Uint16Array(asset, 16, count);
    const alpha = new Uint8Array(asset, 16 + 2 * count, count);
    const shell = new Uint8Array(asset, 16 + 3 * count);
    const html = new Uint8Array(73883360);
    html.set(shell.subarray(0, prefix));
    let offset = prefix;

    notify(0.05, 'Sorting splats');
    const p = new Float32Array(await blob.slice(417).arrayBuffer());
    const order = orderOf(p, tiles);
    const bytes = new Uint8Array(32768 * 24);
    const xyz = new Float32Array(bytes.buffer);
    const words = new Uint32Array(bytes.buffer);
    const sh = f(0.28209479177387814);
    for (let first = 0; first < count; first += 32768) {
      notify(0.2 + 0.7 * first / count, 'Packing full-resolution viewer');
      const n = Math.min(count - first, 32768);
      for (let i = 0; i < n; i++) {
        const index = order[first + i], j = index * 17, b = i * 24;
        let scale = 0;
        for (let k = 0; k < 3; k++) {
          xyz[6*i + k] = p[j + k];
          bytes[b + 12 + k] = round(f(f(0.5 + f(sh * p[j + 6 + k])) * 255));
          scale |= round(f(f(p[j + 10 + k] - low) / step)) << (10 * k);
        }
        words[6*i + 5] = scale;
        bytes[b + 15] = alpha[index];
        const x = p[j+14], y = p[j+15], z = p[j+16], w = p[j+13];
        const norm = f(Math.sqrt(f(f(f(f(x*x) + f(y*y)) + f(z*z)) + f(w*w))));
        bytes[b + 16] = round(f(f(x / norm) * 127));
        bytes[b + 17] = round(f(f(y / norm) * 127));
        bytes[b + 18] = round(f(f(z / norm) * 127));
        bytes[b + 19] = round(f(f(w / norm) * 127));
      }
      html.set(open, offset);
      offset += open.length;
      offset += format.encodeInto(encode(bytes.subarray(0, n * 24)), html.subarray(offset)).written;
      html.set(close, offset);
      offset += close.length;
    }
    html.set(shell.subarray(prefix, prefix + suffix), offset);
    notify(0.93, 'Verifying Poolside.html');
    const digest = await crypto.subtle.digest('SHA-256', html);
    const actual = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
    if (actual !== hash) throw new Error('The viewer failed verification. Use the Python restore tool.');
    notify(1, 'Poolside.html is ready');
    return new Blob([html], {type: 'text/html;charset=utf-8'});
  }

  self.onmessage = async ({data}) => {
    try {
      self.postMessage({blob: await restore(data)});
    } catch (error) {
      self.postMessage({error: error.message});
    }
  };
})();
