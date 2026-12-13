// Tideledger data tables: species, spots, gear and bait.
// Every number the balance depends on lives here so the other modules stay logic-only.

export const RARITY = [
  { name: "Common", color: "#b9c6c2", star: "" },
  { name: "Uncommon", color: "#7fd1a8", star: "✦" },
  { name: "Rare", color: "#6fb7ff", star: "✦✦" },
  { name: "Legendary", color: "#ffc857", star: "✦✦✦" },
];

// phase weights: [dawn, morning, noon, afternoon, dusk, night]
export const SPECIES = [
  { id: "glass-minnow", name: "Glass Minnow", rarity: 0, spots: ["pier", "reeds", "reef"],
    phases: [3, 3, 2, 2, 3, 1], depth: 0, kg: [0.05, 0.3], price: 34, strength: 0.08,
    size: 74, baits: ["worm", "corn"], note: "Silver as a dropped coin, gone as fast." },
  { id: "pebble-perch", name: "Pebble Perch", rarity: 0, spots: ["pier", "reeds"],
    phases: [2, 3, 3, 3, 2, 0], depth: 1, kg: [0.2, 0.9], price: 46, strength: 0.2,
    size: 104, baits: ["worm", "shrimp"], note: "Wears the riverbed like a coat." },
  { id: "reed-dace", name: "Reed Dace", rarity: 0, spots: ["reeds"],
    phases: [3, 3, 2, 2, 3, 0], depth: 0, kg: [0.15, 0.7], price: 48, strength: 0.22,
    size: 108, baits: ["worm", "corn"], note: "A gold stripe down a green back." },
  { id: "mudskipper", name: "Mudskipper", rarity: 0, spots: ["reeds", "pier"],
    phases: [1, 3, 3, 3, 1, 0], depth: 2, kg: [0.1, 0.5], price: 56, strength: 0.18,
    size: 92, baits: ["worm"], note: "Looks at you like you owe it money." },
  { id: "copper-trout", name: "Copper Trout", rarity: 1, spots: ["reeds", "pier"],
    phases: [4, 2, 1, 1, 4, 0], depth: 1, kg: [0.5, 2.4], price: 72, strength: 0.45,
    size: 138, baits: ["spinner", "worm"], note: "Blushes copper at first and last light." },
  { id: "moonbelly-carp", name: "Moonbelly Carp", rarity: 1, spots: ["reeds"],
    phases: [2, 2, 2, 2, 3, 2], depth: 2, kg: [1.2, 5.5], price: 58, strength: 0.55,
    size: 150, baits: ["corn", "worm"], note: "Slow, round, and worth the wait." },
  { id: "lantern-eel", name: "Lantern Eel", rarity: 1, spots: ["pier", "reef"],
    phases: [1, 0, 0, 0, 3, 5], depth: 2, kg: [0.4, 1.8], price: 96, strength: 0.5,
    size: 158, baits: ["glow", "shrimp"], note: "Carries its own row of harbour lights." },
  { id: "thornback-pike", name: "Thornback Pike", rarity: 2, spots: ["reeds", "pier"],
    phases: [3, 2, 1, 2, 3, 1], depth: 1, kg: [1.5, 6.5], price: 88, strength: 0.78,
    size: 176, baits: ["spinner"], note: "All teeth and bad temper." },
  { id: "storm-catfish", name: "Storm Catfish", rarity: 2, spots: ["pier", "reef"],
    phases: [1, 1, 0, 1, 3, 4], depth: 2, kg: [2.0, 9.0], price: 76, strength: 0.82,
    size: 182, baits: ["shrimp", "glow"], note: "Whiskers first, thunder after." },
  { id: "velvet-koi", name: "Velvet Koi", rarity: 2, spots: ["reeds"],
    phases: [3, 2, 2, 2, 3, 1], depth: 0, kg: [0.8, 3.6], price: 150, strength: 0.6,
    size: 152, baits: ["corn"], note: "A festival flag that learned to swim." },
  { id: "gilded-sturgeon", name: "Gilded Sturgeon", rarity: 3, spots: ["reef", "pier"],
    phases: [2, 1, 0, 1, 2, 2], depth: 2, kg: [4.0, 16.0], price: 130, strength: 0.95,
    size: 210, baits: ["shrimp", "glow"], note: "Armoured in old harbour gold." },
  { id: "abyss-lanternfish", name: "Abyss Lanternfish", rarity: 3, spots: ["reef"],
    phases: [0, 0, 0, 0, 1, 6], depth: 2, kg: [0.6, 2.8], price: 260, strength: 0.7,
    size: 140, baits: ["glow"], note: "It fishes for you, a little." },
];

export const JUNK = [
  { id: "old-boot", name: "Soggy Old Boot", price: 1, note: "Size nine. Left foot. Again." },
  { id: "tin-can", name: "Rusty Tin Can", price: 2, note: "The label is long gone. So is lunch." },
  { id: "pearl-oyster", name: "Pearl Oyster", price: 90, note: "A pink pearl, still warm from the deep." },
  { id: "sunken-chest", name: "Sunken Chest", price: 280, note: "Brass bands, harbour gold, no questions." },
];

export const SPOTS = {
  pier: {
    id: "pier", name: "Dawn Pier", bg: "assets/bg-pier.jpg", waterY: 548,
    seat: { x: 318, y: 404 }, blurb: "Lantern light and harbour fish.",
  },
  reeds: {
    id: "reeds", name: "Reed Bank", bg: "assets/bg-reeds.jpg", waterY: 440,
    seat: { x: 292, y: 366 }, blurb: "Willow shade, carp and koi.",
  },
  reef: {
    id: "reef", name: "Deep Reef", bg: "assets/bg-reef.jpg", waterY: 486,
    seat: { x: 352, y: 378 }, blurb: "Dark water, old gold, lanterns.",
  },
};
export const SPOT_ORDER = ["pier", "reeds", "reef"];

export const RODS = [
  { id: "driftwood", name: "Driftwood Rod", price: 0, cast: 430, reel: 58,
    blurb: "Washed up, whittled down, works." },
  { id: "bamboo", name: "Bamboo Rod", price: 180, cast: 540, reel: 68,
    blurb: "Bends like it means it. Casts farther." },
  { id: "carbon", name: "Carbon Rod", price: 520, cast: 650, reel: 82,
    blurb: "Feather-light, harbour-proud." },
  { id: "masterwork", name: "Masterwork Rod", price: 1400, cast: 740, reel: 98,
    blurb: "The rod the ledger dreams about." },
];

export const LINES = [
  { id: "twine", name: "Harbour Twine", price: 0, cap: 100,
    blurb: "Honest string. Snaps honestly too." },
  { id: "braided", name: "Braided Line", price: 160, cap: 132,
    blurb: "Holds through a proper surge." },
  { id: "silksteel", name: "Silksteel Line", price: 480, cap: 168,
    blurb: "Sings before it ever thinks of breaking." },
];

export const BAITS = [
  { id: "worm", name: "Worm", price: 3, depth: 1, blurb: "The old reliable. Everything nibbles." },
  { id: "corn", name: "Sweet Corn", price: 5, depth: 0, blurb: "Carp and koi cannot walk past it." },
  { id: "shrimp", name: "Shrimp", price: 7, depth: 2, blurb: "Salt-water bottom feeders approve." },
  { id: "spinner", name: "Spinner Lure", price: 26, depth: 1, blurb: "Reusable. Predators chase the flash." },
  { id: "glow", name: "Glow Grub", price: 12, depth: 2, blurb: "A small green lantern for deep mouths." },
];

export const DAY_START = 6 * 60;      // 06:00 in minutes
export const DAY_END = 22 * 60;       // 22:00
export const DAY_SECONDS = 480;       // one fishing day in real seconds
export const HARBOUR_FEE = 600;       // coins to earn before the ledger balances

export function phaseOf(minutes) {
  if (minutes < 8 * 60) return 0;        // dawn
  if (minutes < 11 * 60) return 1;       // morning
  if (minutes < 14 * 60) return 2;       // noon
  if (minutes < 17 * 60 + 30) return 3;  // afternoon
  if (minutes < 20 * 60) return 4;       // dusk
  return 5;                              // night
}
export const PHASE_NAMES = ["Dawn", "Morning", "Noon", "Afternoon", "Dusk", "Night"];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || JUNK.find((s) => s.id === id);
}
