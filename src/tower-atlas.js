export const atlasKeys = "paper poison wax thread coal water sand feather glass-prism steam-geyser paper-lantern phoenix-fold venom-tide venom-quill viper-web cursed-seal sandstorm crane-fold seal-press living-manuscript clay-sentinel wind-kite frost-quill toxic-furnace ember-loom cinder-stamp venom-script blight-loom venom-stamp river-script steam-folio venom-font frost-seal ash-kite solar-bombard puppet-master chronos-engine patient-zero stasis-sanctuary tempest-engine sealbolt-ballista silk-sluice incandescent-loom suture-quill skipping-droplet steam-coil venom-ricochet blot-garden kiln-mortar signal-rocket tide-stamp spore-rocket silt-snare solar-codex overcharge-spindle fortune-seal far-reaching-quill catalytic-reactor enduring-script mark-of-ruin binding-testament miasma-crucible tension-clock dune-harrier".split(" ");

// Both DOM portraits and canvas bind markers use the same sheet coordinates.
const metalKeys = [
  "copper", "gold", "charge-vault", "galvanic-bloom",
  "shock-seal", "arc-pylon", "induction-forge", "storm-basin",
  "lodestone", "thunderwing", "gilded-folio", "redeemer",
  "reliquary", "sacred-strings", "solar-crucible", "lightwell",
  "memory-dial", "celestial-quill", "divine-circuit"
];
const tiles = new Map();
function register(keys, file, columns, rows) {
  const url = new URL("../" + file, import.meta.url).href;
  keys.forEach((design, index) => {
    const x = index % columns, y = Math.floor(index / columns);
    tiles.set(design, {
      url, columns, rows, x, y,
      position: (100*x/(columns-1))+"% "+(100*y/(rows-1))+"%",
      size: (100*columns)+"% "+(100*rows)+"%"
    });
  });
}
register(atlasKeys, "atlas-icons.webp", 8, 8);
register(metalKeys, "atlas-metals.webp", 4, 5);
export const portraitTile = info => tiles.get(info?.design ?? info?.root);
