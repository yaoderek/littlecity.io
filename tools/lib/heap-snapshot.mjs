// (Platform 22) A V8 heap snapshot of any size: written to a file as Chrome sends it, read back into typed arrays.
//
// tools/heap-paths.mjs parsed the snapshot with one JSON.parse of the whole text. The Empire's heap in the highlands
// makes a snapshot of over a gigabyte, more than a string may hold, so it choked. Here the snapshot goes to a file a
// chunk at a time (`saveSnapshot`), and `readSnapshot` reads the nodes and edges straight into Uint32Arrays and the
// strings one at a time; nothing the size of the whole is ever a string.
//
//   const snap = readSnapshot(file);  // { count, N, E, nodes, edges, strings, firstEdge, … }
//   snap.retainedSizes(heapOnly)      // dominator-tree retained size of every node (Float64Array); heapOnly: array
//                                     // buffers' backing stores (outside the JS heap's cap) counted as nothing

import fs from 'node:fs';

/** Takes a snapshot of the page behind `cdp` (a Playwright CDP session) into `file`, after three collections. */
export async function saveSnapshot(cdp, file) {
  await cdp.send('HeapProfiler.enable');
  for (let i = 0; i < 3; i++) await cdp.send('HeapProfiler.collectGarbage');
  const fd = fs.openSync(file, 'w');
  const onChunk = (e) => fs.writeSync(fd, e.chunk);
  cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
  try {
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false, captureNumericValue: false });
  } finally {
    cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
    fs.closeSync(fd);
  }
  return fs.statSync(file).size;
}

/** The numbers of a JSON array starting at `at` (just past its '['), into a Uint32Array of `n`. */
function numbers(buf, at, n) {
  const out = new Uint32Array(n);
  let k = 0, v = 0, inNum = false, i = at;
  for (; i < buf.length; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) {
      v = v * 10 + (c - 48);
      inNum = true;
    } else {
      if (inNum) {
        out[k++] = v;
        v = 0;
        inNum = false;
      }
      if (c === 93) break; // ]
    }
  }
  if (k !== n) throw new Error(`heap snapshot: read ${k} numbers, expected ${n}`);
  return { out, end: i + 1 };
}

/** Reads a snapshot file written by saveSnapshot (or saved by DevTools). */
export function readSnapshot(file) {
  const buf = fs.readFileSync(file);
  const find = (s, from = 0) => {
    const i = buf.indexOf(s, from, 'latin1');
    if (i < 0) throw new Error(`heap snapshot: no ${s}`);
    return i;
  };
  const nodesAt = find('"nodes":[');
  const head = JSON.parse(buf.toString('utf8', 0, nodesAt).replace(/,\s*$/, '') + '}');
  const meta = head.snapshot.meta;
  const N = meta.node_fields.length, E = meta.edge_fields.length;
  const { out: nodes, end: afterNodes } = numbers(buf, nodesAt + 9, head.snapshot.node_count * N);
  const edgesAt = find('"edges":[', afterNodes);
  const { out: edges } = numbers(buf, edgesAt + 9, head.snapshot.edge_count * E);
  // The strings, one JSON string at a time.
  const stringsAt = find('"strings":[', edgesAt);
  const strings = [];
  for (let i = stringsAt + 11; i < buf.length; ) {
    const c = buf[i];
    if (c === 34) {
      let j = i + 1;
      while (buf[j] !== 34) j += buf[j] === 92 ? 2 : 1;
      strings.push(JSON.parse(buf.toString('utf8', i, j + 1)));
      i = j + 1;
    } else if (c === 93) break;
    else i++;
  }
  const count = nodes.length / N;
  const nType = meta.node_fields.indexOf('type'), nName = meta.node_fields.indexOf('name'), nId = meta.node_fields.indexOf('id');
  const nSelf = meta.node_fields.indexOf('self_size'), nEdges = meta.node_fields.indexOf('edge_count');
  const eType = meta.edge_fields.indexOf('type'), eName = meta.edge_fields.indexOf('name_or_index'), eTo = meta.edge_fields.indexOf('to_node');
  const nodeTypes = meta.node_types[0], edgeTypes = meta.edge_types[0];
  const firstEdge = new Uint32Array(count + 1);
  for (let i = 0, e = 0; i < count; i++) {
    firstEdge[i] = e;
    e += nodes[i * N + nEdges];
    firstEdge[i + 1] = e;
  }
  const WEAK = edgeTypes.indexOf('weak'), SHORTCUT = edgeTypes.indexOf('shortcut');
  const snap = {
    meta, N, E, nodes, edges, strings, count, firstEdge, nodeTypes, edgeTypes,
    type: (i) => nodeTypes[nodes[i * N + nType]],
    name: (i) => strings[nodes[i * N + nName]],
    id: (i) => nodes[i * N + nId],
    self: (i) => nodes[i * N + nSelf],
    edgeType: (e) => edgeTypes[edges[e * E + eType]],
    edgeTo: (e) => edges[e * E + eTo] / N,
    edgeName: (e) => {
      const t = edgeTypes[edges[e * E + eType]];
      const v = edges[e * E + eName];
      return t === 'element' || t === 'hidden' ? `[${v}]` : `.${strings[v]}`;
    },
    /** A strong edge: not weak, not a shortcut (what keeps the node it points to alive). */
    strong: (e) => {
      const t = edges[e * E + eType];
      return t !== WEAK && t !== SHORTCUT;
    },
    /** The property names of node i (property edges only). */
    props(i) {
      const out = [];
      for (let e = firstEdge[i]; e < firstEdge[i + 1]; e++) if (edgeTypes[edges[e * E + eType]] === 'property') out.push(strings[edges[e * E + eName]]);
      return out;
    },
  };
  snap.retainedSizes = (heapOnly = false) => retained(snap, heapOnly);
  return snap;
}

/**
 * Every node's retained size: what would be freed with it (the sum of self sizes over its subtree in the dominator
 * tree). Cooper, Harvey and Kennedy's iterative algorithm over a reverse post-order of the strong edges from the root
 * (node 0); nodes not reached from the root get 0.
 */
function retained(snap, heapOnly) {
  const { count, firstEdge } = snap;
  // Reverse post-order by an explicit stack.
  const order = new Int32Array(count).fill(-1); // post-order number
  const post = new Uint32Array(count); // post-order → node
  const stack = new Uint32Array(count), edgeAt = new Uint32Array(count);
  const seen = new Uint8Array(count);
  let sp = 0, n = 0;
  stack[sp++] = 0;
  seen[0] = 1;
  edgeAt[0] = firstEdge[0];
  while (sp) {
    const v = stack[sp - 1];
    let pushed = false;
    while (edgeAt[v] < firstEdge[v + 1]) {
      const e = edgeAt[v]++;
      if (!snap.strong(e)) continue;
      const w = snap.edgeTo(e);
      if (seen[w]) continue;
      seen[w] = 1;
      edgeAt[w] = firstEdge[w];
      stack[sp++] = w;
      pushed = true;
      break;
    }
    if (!pushed) {
      sp--;
      order[v] = n;
      post[n++] = v;
    }
  }
  // Predecessors (strong edges between reached nodes), as a CSR.
  const predCount = new Uint32Array(count + 1);
  for (let v = 0; v < count; v++) {
    if (order[v] < 0) continue;
    for (let e = firstEdge[v]; e < firstEdge[v + 1]; e++) if (snap.strong(e)) predCount[snap.edgeTo(e) + 1]++;
  }
  for (let i = 0; i < count; i++) predCount[i + 1] += predCount[i];
  const preds = new Uint32Array(predCount[count]);
  const fill = predCount.slice(0, count);
  for (let v = 0; v < count; v++) {
    if (order[v] < 0) continue;
    for (let e = firstEdge[v]; e < firstEdge[v + 1]; e++) if (snap.strong(e)) preds[fill[snap.edgeTo(e)]++] = v;
  }
  // Immediate dominators by post-order number.
  const idom = new Int32Array(n).fill(-1);
  const root = order[0];
  idom[root] = root;
  const intersect = (a, b) => {
    while (a !== b) {
      while (a < b) a = idom[a];
      while (b < a) b = idom[b];
    }
    return a;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (let k = n - 1; k >= 0; k--) {
      if (k === root) continue;
      const v = post[k];
      let d = -1;
      for (let p = predCount[v]; p < predCount[v + 1]; p++) {
        const u = order[preds[p]];
        if (u < 0 || idom[u] < 0) continue;
        d = d < 0 ? u : intersect(u, d);
      }
      if (d >= 0 && idom[k] !== d) {
        idom[k] = d;
        changed = true;
      }
    }
  }
  const size = new Float64Array(count);
  const byPost = new Float64Array(n);
  for (let k = 0; k < n; k++) byPost[k] = heapOnly && snap.name(post[k]) === 'system / JSArrayBufferData' ? 0 : snap.self(post[k]);
  // Children come before their dominator in post-order (a dominator is an ancestor in the DFS tree).
  for (let k = 0; k < n; k++) if (k !== root) byPost[idom[k]] += byPost[k];
  for (let k = 0; k < n; k++) size[post[k]] = byPost[k];
  snap.dominator = (v) => (order[v] < 0 ? -1 : post[idom[order[v]]]);
  return size;
}
