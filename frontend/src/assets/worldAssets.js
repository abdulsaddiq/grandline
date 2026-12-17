/**
 * Centralized Asset Registry for GRAND LINE — The Living One Piece World.
 *
 * Categories:
 * - backgrounds: Beach, ocean, sky, and deck layers
 * - characters: Companion sprites/artwork (Stage 2)
 * - devilFruits: Canon Devil Fruit illustrations (Stage 3)
 * - hakiEffects: Haki aura & visual overlays (Stage 4)
 * - wantedPosters: Profile poster frames & stamps (Stage 5)
 * - pirateFlags: Jolly Roger & crew flags
 * - ships: Distant & docked pirate vessels
 * - environmentObjects: Barrels, ropes, compasses, chests, Den Den Mushi
 * - uiTextures: Weathered wood, parchment, canvas, brass
 * - soundEffects: Optional ambient audio (Stage 5, off by default)
 */

export const WORLD_ASSETS = {
  backgrounds: {
    sky: "procedural://tropical-sky",
    ocean: "procedural://grand-line-ocean",
    beach: "procedural://sandy-shore",
  },
  ships: {
    distantGalleon: "procedural://pirate-galleon",
  },
  pirateFlags: {
    strawHatBanner: "procedural://pirate-flag",
  },
  environmentObjects: {
    palmTree: "procedural://tropical-palm",
    woodenDeck: "procedural://weathered-deck",
    compass: "procedural://brass-compass",
    barrel: "procedural://oak-barrel",
  },
  characters: {
    // Stage 2: Add supplied character artwork paths here
    companionIdle: null,
    companionAwake: null,
  },
  devilFruits: {},
  hakiEffects: {},
  soundEffects: {},
};
