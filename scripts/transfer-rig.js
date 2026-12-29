#!/usr/bin/env node
// Transfere esqueleto (Armature + skin + animações) e pesos (JOINTS_0 / WEIGHTS_0)
// de um modelo .glb com rig (ex.: guard_t2.glb) para um modelo .glb sem rig na mesma A-Pose.
// Uso: node scripts/transfer-rig.js <rigged.glb> <unrigged.glb> <output.glb>
const fs = require('fs');
const path = require('path');

function readGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546C67) throw new Error('Invalid GLB magic in ' + filePath);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const binStart = 20 + jsonLen;
  const binLen = buf.readUInt32LE(binStart);
  const bin = buf.slice(binStart + 8, binStart + 8 + binLen);
  return { json, bin };
}

function getAccessorSlice(gltf, accIdx) {
  const acc = gltf.json.accessors[accIdx];
  const bv = gltf.json.bufferViews[acc.bufferView];
  const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
  const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[acc.type];
  const elemSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[acc.componentType];
  const totalBytes = acc.count * comps * elemSize;
  const slice = Buffer.from(gltf.bin.subarray(start, start + totalBytes));
  return { acc, bv, comps, elemSize, slice };
}

function readTypedArray(gltf, accIdx) {
  const { acc, comps, slice } = getAccessorSlice(gltf, accIdx);
  const ab = slice.buffer.slice(slice.byteOffset, slice.byteOffset + slice.byteLength);
  let arr;
  if (acc.componentType === 5126) arr = new Float32Array(ab);
  else if (acc.componentType === 5121) arr = new Uint8Array(ab);
  else if (acc.componentType === 5123) arr = new Uint16Array(ab);
  else if (acc.componentType === 5125) arr = new Uint32Array(ab);
  else throw new Error('Unsupported componentType: ' + acc.componentType);
  return { acc, comps, arr };
}

function pad4(buf, byteVal) {
  const rem = buf.length % 4;
  if (!rem) return buf;
  return Buffer.concat([buf, Buffer.alloc(4 - rem, byteVal)]);
}

function run(rigPath, rawPath, outPath) {
  console.log('Lendo rig:', rigPath);
  const rig = readGlb(rigPath);
  console.log('Lendo malha sem rig:', rawPath);
  const raw = readGlb(rawPath);

  const rigPrim = rig.json.meshes[0].primitives[0];
  const rawPrim = raw.json.meshes[0].primitives[0];

  const rPos = readTypedArray(rig, rigPrim.attributes.POSITION);
  const rJnt = readTypedArray(rig, rigPrim.attributes.JOINTS_0);
  const rWgt = readTypedArray(rig, rigPrim.attributes.WEIGHTS_0);
  const tPos = readTypedArray(raw, rawPrim.attributes.POSITION);

  // Construir grade espacial 3D para k-NN rápido
  const cellSize = 0.028;
  const grid = new Map();
  const keyOf = (ix, iy, iz) => `${ix},${iy},${iz}`;
  for (let i = 0; i < rPos.acc.count; i++) {
    const x = rPos.arr[i * 3], y = rPos.arr[i * 3 + 1], z = rPos.arr[i * 3 + 2];
    const k = keyOf(Math.floor(x / cellSize), Math.floor(y / cellSize), Math.floor(z / cellSize));
    let bucket = grid.get(k);
    if (!bucket) { bucket = []; grid.set(k, bucket); }
    bucket.push(i);
  }

  const outCount = tPos.acc.count;
  const outJoints = new Uint8Array(outCount * 4);
  const outWeights = new Float32Array(outCount * 4);
  const K = 4;

  const t0 = Date.now();
  let exactHits = 0;
  for (let i = 0; i < outCount; i++) {
    const x = tPos.arr[i * 3], y = tPos.arr[i * 3 + 1], z = tPos.arr[i * 3 + 2];
    const cx = Math.floor(x / cellSize), cy = Math.floor(y / cellSize), cz = Math.floor(z / cellSize);

    // Buscar candidatos expandindo o raio se necessário
    const best = []; // [{idx, d2}]
    for (let rad = 1; rad <= 5; rad++) {
      best.length = 0;
      for (let dx = -rad; dx <= rad; dx++) {
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dz = -rad; dz <= rad; dz++) {
            const bucket = grid.get(keyOf(cx + dx, cy + dy, cz + dz));
            if (!bucket) continue;
            for (let b = 0; b < bucket.length; b++) {
              const j = bucket[b];
              const vx = rPos.arr[j * 3] - x;
              const vy = rPos.arr[j * 3 + 1] - y;
              const vz = rPos.arr[j * 3 + 2] - z;
              const d2 = vx * vx + vy * vy + vz * vz;
              if (best.length < K) {
                best.push({ idx: j, d2 });
                if (best.length === K) best.sort((a, b2) => a.d2 - b2.d2);
              } else if (d2 < best[K - 1].d2) {
                best[K - 1] = { idx: j, d2 };
                best.sort((a, b2) => a.d2 - b2.d2);
              }
            }
          }
        }
      }
      if (best.length >= K && best[K - 1].d2 <= (rad * cellSize) * (rad * cellSize)) break;
      if (best.length >= 1 && rad >= 3) break;
    }

    if (!best.length) {
      // Fallback raro: busca linear
      let bi = 0, bd2 = Infinity;
      for (let j = 0; j < rPos.acc.count; j++) {
        const vx = rPos.arr[j * 3] - x, vy = rPos.arr[j * 3 + 1] - y, vz = rPos.arr[j * 3 + 2] - z;
        const d2 = vx * vx + vy * vy + vz * vz;
        if (d2 < bd2) { bd2 = d2; bi = j; }
      }
      best.push({ idx: bi, d2: bd2 });
    }

    if (best[0].d2 < 1e-10) {
      exactHits++;
      const j = best[0].idx;
      for (let k = 0; k < 4; k++) {
        outJoints[i * 4 + k] = rJnt.arr[j * 4 + k];
        outWeights[i * 4 + k] = rWgt.arr[j * 4 + k];
      }
      continue;
    }

    // Ponderação inversa à distância pelos K vizinhos
    const accMap = new Map();
    for (let m = 0; m < best.length; m++) {
      const { idx, d2 } = best[m];
      const distW = 1 / (Math.sqrt(d2) + 0.0005);
      for (let k = 0; k < 4; k++) {
        const w = rWgt.arr[idx * 4 + k] * distW;
        if (w <= 0) continue;
        const jId = rJnt.arr[idx * 4 + k];
        accMap.set(jId, (accMap.get(jId) || 0) + w);
      }
    }

    const sorted = Array.from(accMap.entries()).sort((a, b) => b[1] - a[1]).slice(0, 4);
    let sum = 0;
    for (let k = 0; k < sorted.length; k++) sum += sorted[k][1];
    if (sum <= 0) {
      outJoints[i * 4] = 0; outWeights[i * 4] = 1;
    } else {
      for (let k = 0; k < sorted.length; k++) {
        outJoints[i * 4 + k] = sorted[k][0];
        outWeights[i * 4 + k] = sorted[k][1] / sum;
      }
    }
  }
  console.log(`Pesos transferidos para ${outCount} vértices em ${Date.now() - t0}ms (matches exatos: ${exactHits})`);

  // Montar novo GLB preservando esqueleto + animações do rig e malha + texturas do raw
  const chunks = [];
  let offset = 0;
  const newBufferViews = [];
  const newAccessors = [];

  function pushBytes(buf, target) {
    const b = Buffer.from(buf);
    const viewIdx = newBufferViews.length;
    const bv = { buffer: 0, byteOffset: offset, byteLength: b.length };
    if (target) bv.target = target;
    newBufferViews.push(bv);
    const padded = pad4(b, 0);
    chunks.push(padded);
    offset += padded.length;
    return viewIdx;
  }

  function cloneRigAccessor(oldAccIdx) {
    const oldAcc = rig.json.accessors[oldAccIdx];
    const oldBv = rig.json.bufferViews[oldAcc.bufferView];
    const start = (oldBv.byteOffset || 0) + (oldAcc.byteOffset || 0);
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[oldAcc.type];
    const elemSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[oldAcc.componentType];
    const data = rig.bin.subarray(start, start + oldAcc.count * comps * elemSize);
    const bvIdx = pushBytes(data);
    const accIdx = newAccessors.length;
    const na = { ...oldAcc, bufferView: bvIdx, byteOffset: 0 };
    newAccessors.push(na);
    return accIdx;
  }

  function cloneRawAccessor(oldAccIdx, target) {
    const oldAcc = raw.json.accessors[oldAccIdx];
    const oldBv = raw.json.bufferViews[oldAcc.bufferView];
    const start = (oldBv.byteOffset || 0) + (oldAcc.byteOffset || 0);
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[oldAcc.type];
    const elemSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[oldAcc.componentType];
    const data = raw.bin.subarray(start, start + oldAcc.count * comps * elemSize);
    const bvIdx = pushBytes(data, target);
    const accIdx = newAccessors.length;
    const na = { ...oldAcc, bufferView: bvIdx, byteOffset: 0 };
    newAccessors.push(na);
    return accIdx;
  }

  // 1) Malha alvo (POSITION, NORMAL, TEXCOORD_0, indices) + JOINTS_0 + WEIGHTS_0
  const posAccIdx = cloneRawAccessor(rawPrim.attributes.POSITION, 34962);
  const normAccIdx = rawPrim.attributes.NORMAL !== undefined ? cloneRawAccessor(rawPrim.attributes.NORMAL, 34962) : undefined;
  const uvAccIdx = rawPrim.attributes.TEXCOORD_0 !== undefined ? cloneRawAccessor(rawPrim.attributes.TEXCOORD_0, 34962) : undefined;
  const idxAccIdx = rawPrim.indices !== undefined ? cloneRawAccessor(rawPrim.indices, 34963) : undefined;

  const jntBvIdx = pushBytes(Buffer.from(outJoints.buffer), 34962);
  const jntAccIdx = newAccessors.length;
  newAccessors.push({ bufferView: jntBvIdx, byteOffset: 0, componentType: 5121, count: outCount, type: 'VEC4' });

  const wgtBvIdx = pushBytes(Buffer.from(outWeights.buffer), 34962);
  const wgtAccIdx = newAccessors.length;
  newAccessors.push({ bufferView: wgtBvIdx, byteOffset: 0, componentType: 5126, count: outCount, type: 'VEC4' });

  // 2) Imagens da malha alvo
  const newImages = (raw.json.images || []).map(img => {
    const oldBv = raw.json.bufferViews[img.bufferView];
    const data = raw.bin.subarray(oldBv.byteOffset || 0, (oldBv.byteOffset || 0) + oldBv.byteLength);
    const bvIdx = pushBytes(data);
    return { mimeType: img.mimeType, name: img.name, bufferView: bvIdx };
  });

  // 3) Skins do rig (inverseBindMatrices)
  const rigAccMap = new Map();
  const mapRigAcc = idx => {
    if (!rigAccMap.has(idx)) rigAccMap.set(idx, cloneRigAccessor(idx));
    return rigAccMap.get(idx);
  };
  const newSkins = (rig.json.skins || []).map(s => ({
    ...s,
    inverseBindMatrices: s.inverseBindMatrices !== undefined ? mapRigAcc(s.inverseBindMatrices) : undefined
  }));

  // 4) Animações do rig
  const newAnims = (rig.json.animations || []).map(anim => ({
    ...anim,
    samplers: anim.samplers.map(sp => ({
      ...sp,
      input: mapRigAcc(sp.input),
      output: mapRigAcc(sp.output)
    }))
  }));

  // 5) Primitive e mesh
  const attrs = { POSITION: posAccIdx };
  if (normAccIdx !== undefined) attrs.NORMAL = normAccIdx;
  if (uvAccIdx !== undefined) attrs.TEXCOORD_0 = uvAccIdx;
  attrs.JOINTS_0 = jntAccIdx;
  attrs.WEIGHTS_0 = wgtAccIdx;
  const newPrim = { attributes: attrs, material: 0, mode: rawPrim.mode !== undefined ? rawPrim.mode : 4 };
  if (idxAccIdx !== undefined) newPrim.indices = idxAccIdx;

  const newJson = {
    asset: { version: '2.0', generator: 'lobo-branco-rig-transfer' },
    scene: rig.json.scene || 0,
    scenes: rig.json.scenes,
    nodes: rig.json.nodes,
    skins: newSkins,
    meshes: [{ name: rig.json.meshes[0].name || 'GuardMesh', primitives: [newPrim] }],
    materials: raw.json.materials,
    textures: raw.json.textures,
    samplers: raw.json.samplers,
    images: newImages,
    animations: newAnims,
    accessors: newAccessors,
    bufferViews: newBufferViews,
    buffers: [{ byteLength: offset }]
  };

  let jsonBuf = Buffer.from(JSON.stringify(newJson), 'utf8');
  jsonBuf = pad4(jsonBuf, 0x20);
  const binBuf = Buffer.concat(chunks);

  const totalLen = 12 + 8 + jsonBuf.length + 8 + binBuf.length;
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546C67, 0); // glTF
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(totalLen, 8);

  const jHdr = Buffer.alloc(8);
  jHdr.writeUInt32LE(jsonBuf.length, 0);
  jHdr.writeUInt32LE(0x4E4F534A, 4); // JSON

  const bHdr = Buffer.alloc(8);
  bHdr.writeUInt32LE(binBuf.length, 0);
  bHdr.writeUInt32LE(0x004E4942, 4); // BIN

  fs.writeFileSync(outPath, Buffer.concat([header, jHdr, jsonBuf, bHdr, binBuf]));
  console.log('Salvo com sucesso:', outPath, `(${(totalLen / 1024 / 1024).toFixed(2)} MB)`);
}

const args = process.argv.slice(2);
if (args.length < 3) {
  console.error('Uso: node scripts/transfer-rig.js <rigged.glb> <unrigged.glb> <output.glb>');
  process.exit(1);
}
run(path.resolve(args[0]), path.resolve(args[1]), path.resolve(args[2]));
