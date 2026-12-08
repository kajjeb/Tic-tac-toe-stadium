// Used once (2026-12-08) to build models/fighter_*.glb: copies the clips from
// Meshy single-animation exports into the fighter file, matching bones by name.
// Run: node tools/merge-clips.mjs base.glb out.glb idle.glb Idle victory.glb Victory dead.glb Defeat
// (needs @gltf-transform/core and @gltf-transform/extensions), then shrink with
// gltf-transform optimize (see README).
// Adds clips from Meshy single-animation exports to a fighter, matching bones by name.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const [base, out, ...pairs] = process.argv.slice(2);
const doc = await io.read(base), root = doc.getRoot(), buf = root.listBuffers()[0];
const byName = new Map(root.listNodes().map((n) => [n.getName(), n]));
for (let i = 0; i < pairs.length; i += 2) {
  const src = await io.read(pairs[i]), name = pairs[i + 1];
  for (const a of src.getRoot().listAnimations()) {
    const anim = doc.createAnimation(name); let n = 0;
    for (const ch of a.listChannels()) {
      const target = byName.get(ch.getTargetNode().getName()); if (!target) continue;
      const s = ch.getSampler(), copy = (acc) => doc.createAccessor().setType(acc.getType()).setArray(acc.getArray().slice()).setBuffer(buf);
      const sm = doc.createAnimationSampler().setInput(copy(s.getInput())).setOutput(copy(s.getOutput())).setInterpolation(s.getInterpolation());
      anim.addSampler(sm).addChannel(doc.createAnimationChannel().setTargetNode(target).setTargetPath(ch.getTargetPath()).setSampler(sm)); n++;
    }
    console.log(name, 'channels', n, 'of', a.listChannels().length);
  }
}
await io.write(out, doc);
