/**
 * Stage 4 — Canon-Aware Haki & Other Power Systems Encyclopedia.
 *
 * Only "observation" and "armament" have backend progression support.
 * Conqueror's Haki and Other Power Systems are Encyclopedia-only records.
 */

export const HAKI_ENCYCLOPEDIA = [
  {
    id: "observation",
    name: "Kenbunshoku Haki (Observation Haki)",
    japaneseName: "見聞色の覇気",
    implemented: true,
    description:
      "A sixth sense that attunes the user to the presence, emotions, intent, and immediate actions of others around them.",
    basicApplications: [
      "Presence Detection: Sense living beings even through walls or across vast distances.",
      "Emotion & Intent Perception: Read hostile intent and emotional states before an attack lands.",
    ],
    advancedApplications: [
      "Future Sight: Peer several seconds into the future to see outcomes before they occur.",
      "Observation Killing (advanced Conqueror's counter): Suppress one's own presence from another's Future Sight.",
    ],
    knownUsers: ["Monkey D. Luffy", "Charlotte Katakuri", "Shanks", "Sanji", "Usopp", "Issho (Fujitora)"],
    distinction:
      "Basic Observation reads intent and presence in the present moment; Advanced Future Sight perceives exact visual and auditory events seconds ahead.",
  },
  {
    id: "armament",
    name: "Busoshoku Haki (Armament Haki)",
    japaneseName: "武装色の覇気",
    implemented: true,
    description:
      "Projects the user's spiritual energy as invisible or blackened armor, boosting offense and defense while bypassing Logia intangibility.",
    basicApplications: [
      "Invisible Armor: Coat limbs or weapons to strike Devil Fruit users' true bodies.",
      "Hardening (Koka): Concentrate Armament into a dense, blackened metallic coating.",
    ],
    advancedApplications: [
      "Emission (Ryuo): Project Haki outward from the body to strike without direct physical contact.",
      "Internal Destruction: Flow Haki inside a target to shatter defenses from within.",
    ],
    knownUsers: ["Monkey D. Luffy", "Roronoa Zoro", "Silvers Rayleigh", "Hyogoro", "Sabo", "Vergo"],
    distinction:
      "Basic Hardening reinforces the surface of the body or weapon; Emission projects force outward, and Internal Destruction bypasses outer armor entirely.",
  },
  {
    id: "conquerors",
    name: "Haoshoku Haki (Conqueror's Haki)",
    japaneseName: "覇王色の覇気",
    implemented: false,
    description:
      "A rare form of Haki possessed by only one in several million people, capable of exerting the user's willpower directly over others.",
    basicApplications: [
      "Willpower Surge: Overwhelm and knock unconscious weak-willed foes in a wide radius.",
      "Environmental Shockwaves: Clash with another Conqueror's user to split the sky.",
    ],
    advancedApplications: [
      "Conqueror's Coating (Haoshoku Infusion): Infuse attacks with Conqueror's Haki for immense, non-contact striking power.",
    ],
    knownUsers: ["Monkey D. Luffy", "Shanks", "Gol D. Roger", "Edward Newgate", "Kaidou", "Roronoa Zoro"],
    distinction:
      "Unlike Observation and Armament, Conqueror's Haki cannot be learned through training alone—it is an innate trait that grows only as the user's spirit matures.",
  },
];

export const OTHER_POWER_CATEGORIES = [
  "All",
  "Martial Arts",
  "Racial Abilities",
  "Technology",
  "Special Abilities",
];

export const OTHER_POWERS_ENCYCLOPEDIA = [
  {
    id: "rokushiki",
    name: "Rokushiki (Six Powers)",
    category: "Martial Arts",
    description:
      "Superhuman martial arts style practiced by World Government agents (CP9, CP0) and Marine officers.",
    techniques: [
      "Soru: Kick the ground ten times in an instant for high-speed movement.",
      "Geppo: Kick off the air itself to stay airborne.",
      "Tekkai: Tense muscles to the hardness of iron.",
      "Rankyaku: Launch compressed air blades with high-speed kicks.",
      "Shigan: Pierce targets with a finger-jab at bullet speed.",
      "Kami-e: Relax the body to flow around attacks like paper.",
      "Rokuogan: Secret seventh technique releasing a devastating internal shockwave.",
    ],
    knownUsers: ["Rob Lucci", "Kaku", "Jabra", "Koby"],
  },
  {
    id: "fishman_karate",
    name: "Fish-Man Karate & Fish-Man Jujutsu",
    category: "Martial Arts",
    description:
      "Aquatic martial arts that manipulate water molecules in the air, sea, and opponents' bodies.",
    techniques: [
      "Fish-Man Karate: Focuses on shockwaves and strikes (e.g., Brick Fist, Vagabond Drill) that bypass physical guards via water vibrations.",
      "Fish-Man Jujutsu: Focuses on grappling, throwing, and directly controlling currents of water (e.g., Mizugokoro, Ocean Current Shoulder Throw).",
    ],
    knownUsers: ["Jinbe", "Hack", "Arlong", "Hody Jones"],
  },
  {
    id: "electro",
    name: "Electro",
    category: "Racial Abilities",
    description:
      "Innate ability of the Mink Tribe to generate and channel static electricity through their fur and weapons.",
    techniques: ["Electrical Luna", "Electro Claw"],
    knownUsers: ["Carrot", "Inuarashi", "Nekomamushi", "Pedro"],
  },
  {
    id: "sulong",
    name: "Sulong (Moon Lion)",
    category: "Racial Abilities",
    description:
      "True form of the Mink Tribe triggered by staring at a full moon, dramatically amplifying speed, strength, and Electro output.",
    techniques: ["Full-moon transformation (risks exhaustion if uncontrolled)"],
    knownUsers: ["Carrot", "Inuarashi", "Nekomamushi", "Bepo (via Rumble Ball)"],
  },
  {
    id: "lunarian",
    name: "Lunarian Racial Abilities",
    category: "Racial Abilities",
    description:
      "Innate traits of the near-extinct Lunarian race, allowing them to conjure fire and trade durability for speed.",
    techniques: [
      "Flame-On: Near-invulnerable durability.",
      "Flame-Off: Extreme speed at the cost of reduced defense.",
    ],
    knownUsers: ["King (Alber)", "Seraphim"],
  },
  {
    id: "germa_tech",
    name: "Germa 66 Science & Raid Suits",
    category: "Technology",
    description:
      "Genetic enhancements and shape-memory Raid Suit technology engineered by Vinsmoke Judge.",
    techniques: ["Exoskeleton durability", "Elemental/stealth Raid Suit abilities", "Ifrit Jambe synergy"],
    knownUsers: ["Sanji", "Vinsmoke Reiju", "Vinsmoke Ichiji", "Vinsmoke Niji", "Vinsmoke Yonji"],
  },
  {
    id: "cyborg_mods",
    name: "Cyborg Modifications",
    category: "Technology",
    description:
      "Mechanical body augmentations powered by cola or advanced Vega-tech.",
    techniques: ["Radical Beam", "Coup de Vent", "General Franky"],
    knownUsers: ["Franky", "Bartholomew Kuma (Pacifista)"],
  },
  {
    id: "voice_of_all_things",
    name: "Voice of All Things",
    category: "Special Abilities",
    description:
      "A rare, mysterious ability to hear the 'voice' of Sea Kings, Zunesha, and Poneglyphs without formal translation.",
    techniques: ["Passive comprehension of ancient/non-human voices"],
    knownUsers: ["Gol D. Roger", "Monkey D. Luffy", "Kozuki Oden", "Kozuki Momonosuke"],
  },
];
