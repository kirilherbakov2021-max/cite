set -eu
dest=../assets/3d
mkdir -p "$dest/draco"
for f in raw/*.glb; do
  node_modules/.bin/gltf-transform draco "$f" "$dest/${f##*/}"
done
cp node_modules/three/examples/jsm/libs/draco/gltf/{draco_decoder.wasm,draco_wasm_wrapper.js} "$dest/draco/"
