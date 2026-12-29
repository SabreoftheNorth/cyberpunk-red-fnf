import type { SingleShotTable } from "./ranges";
import type {
  AmmunitionDefinition, ArmorDefinition, ContentSource, CoreRole,
  RoleDefinition, SkillCategory, SkillDefinition, StatKey, WeaponDefinition, WeaponQuality,
} from "../../domain/models";
import { CORE_ROLES } from "../../domain/models";

function source(...pages: number[]): ContentSource {
  return {
    origin: "official", packId: "core",
    reference: { book: "Cyberpunk RED Core Rulebook", pages },
  };
}

// Core pp. 82–85, 130–142. Each entry is a skill family, not a sheet slot.
// IDs match the existing handgun and language references.
function skills(
  category: SkillCategory,
  page: number,
  stat: StatKey,
  ...names: string[]
): SkillDefinition[] {
  return names.map((name) => ({
    id: name.toLowerCase().replace(/ & |[ /]/g, "-"),
    name, category, stat,
    costMultiplier: [
      "Pilot Air Vehicle", "Martial Arts", "Autofire", "Heavy Weapons",
      "Demolitions", "Electronics/Security Tech", "Paramedic",
    ].includes(name) ? 2 : 1,
    requiresSpecialization: [
      "Language", "Local Expert", "Science", "Martial Arts", "Play Instrument",
    ].includes(name),
    source: source(page),
  }));
}

export const CORE_SKILLS: readonly SkillDefinition[] = [
  ...skills("awareness", 82, "WILL", "Concentration"),
  ...skills("awareness", 82, "INT", "Conceal/Reveal Object", "Lip Reading", "Perception", "Tracking"),
  ...skills("body", 82, "DEX", "Athletics", "Contortionist", "Dance", "Stealth"),
  ...skills("body", 82, "WILL", "Endurance", "Resist Torture/Drugs"),
  ...skills("control", 82, "REF", "Drive Land Vehicle", "Pilot Air Vehicle", "Pilot Sea Vehicle", "Riding"),
  ...skills("education", 82, "INT", "Accounting", "Animal Handling", "Bureaucracy",
    "Business", "Composition", "Criminology"),
  ...skills("education", 83, "INT", "Cryptography", "Deduction", "Education", "Gamble",
    "Language", "Library Search", "Local Expert", "Science", "Tactics", "Wilderness Survival"),
  ...skills("fighting", 83, "DEX", "Brawling", "Evasion", "Martial Arts", "Melee Weapon"),
  ...skills("performance", 83, "COOL", "Acting"),
  ...skills("performance", 83, "TECH", "Play Instrument"),
  ...skills("ranged-weapon", 83, "REF", "Archery", "Autofire"),
  ...skills("ranged-weapon", 84, "REF", "Handgun", "Heavy Weapons", "Shoulder Arms"),
  ...skills("social", 84, "COOL", "Bribery", "Interrogation", "Persuasion",
    "Personal Grooming", "Streetwise", "Trading", "Wardrobe & Style"),
  ...skills("social", 84, "EMP", "Conversation", "Human Perception"),
  ...skills("technique", 84, "TECH", "Air Vehicle Tech", "Basic Tech", "Cybertech",
    "Demolitions", "Electronics/Security Tech", "First Aid", "Forgery", "Land Vehicle Tech", "Paint/Draw/Sculpt"),
  ...skills("technique", 85, "TECH", "Paramedic", "Photography/Film", "Pick Lock",
    "Pick Pocket", "Sea Vehicle Tech", "Weaponstech"),
];

// Core pp. 96–97, 184–185, 350. Signed penalties. Cost is per purchase,
// including both locations for a single Bodyweight Suit.
function armor(
  id: string, name: string, stoppingPower: number, armorPenalty: number, costEb: number,
): ArmorDefinition {
  return {
    id, name, stoppingPower, armorPenalty, costEb, category: "armor",
    supportedLocations: ["head", "body"], sourceType: "worn",
    source: source(96, 97, 184, 185, 350), tags: [],
    ...(id === "bodyweight-suit" ? { pairedSuit: true } : {}),
  };
}

export const CORE_ARMOR = [
  armor("leathers", "Leathers", 4, 0, 20),
  armor("kevlar", "Kevlar", 7, 0, 50),
  armor("light-armorjack", "Light Armorjack", 11, 0, 100),
  armor("bodyweight-suit", "Bodyweight Suit", 11, 0, 1000),
  armor("medium-armorjack", "Medium Armorjack", 12, -2, 100),
  armor("heavy-armorjack", "Heavy Armorjack", 13, -2, 500),
  armor("flak", "Flak", 15, -4, 500),
  armor("metalgear", "Metalgear", 18, -4, 5000),
];

// Core p. 342. Reference prices only. Preparation never spends money.
const prices: Record<number, { poor: number; excellent: number }> = {
  50: { poor: 20, excellent: 100 },
  100: { poor: 50, excellent: 500 },
  500: { poor: 100, excellent: 1000 },
};

export function weaponPrice(standard: number, quality: WeaponQuality) {
  return quality === "standard" ? standard : prices[standard]?.[quality];
}

// Core pp. 170–173, 341, 344. Each profile describes only the supported mode.
function firearm(
  id: string, name: string, table: SingleShotTable, ammunition: string,
  capacity: number, dice: number, rateOfFire: 1 | 2, concealable: boolean, costEb: number,
): WeaponDefinition {
  const handgun = table === "pistol" || table === "smg";
  return {
    id, name, weaponTypeId: id, weaponCategory: "ranged", category: "weapon",
    source: source(94, 170, 171, 173, 341, 342, 343, 344), tags: [], costEb,
    defaultQuality: "standard", handsRequired: handgun ? 1 : 2, exotic: false,
    concealable, attachmentSlots: 3,
    ammunitionFeed: { type: "magazine", capacity, compatibleAmmoTypeIds: [ammunition] },
    attackProfiles: [{
      id: id + "-single-shot", name: "Single Shot", mode: "single-shot",
      skillId: handgun ? "handgun" : "shoulder-arms", rangeTableId: table,
      rateOfFire, damage: { count: dice, sides: 6 },
      ammunitionCost: 1, allowsAimedShot: true, compatibleAmmoTypeIds: [ammunition],
    }],
  };
}

export const CORE_PISTOLS = [
  firearm("medium-pistol", "Medium Pistol", "pistol", "medium-pistol", 12, 2, 2, true, 50),
  firearm("heavy-pistol", "Heavy Pistol", "pistol", "heavy-pistol", 8, 3, 2, true, 100),
  firearm("very-heavy-pistol", "Very Heavy Pistol", "pistol", "very-heavy-pistol", 8, 4, 1, false, 100),
];

export const CORE_FIREARMS = [
  ...CORE_PISTOLS,
  firearm("smg", "SMG", "smg", "medium-pistol", 30, 2, 1, true, 100),
  firearm("heavy-smg", "Heavy SMG", "smg", "heavy-pistol", 40, 3, 1, false, 100),
  firearm("shotgun", "Shotgun", "shotgun-slug", "slug", 4, 5, 1, false, 500),
  firearm("assault-rifle", "Assault Rifle", "assault-rifle", "rifle", 25, 5, 1, false, 500),
  firearm("sniper-rifle", "Sniper Rifle", "sniper-rifle", "rifle", 4, 5, 1, false, 500),
];

// Core pp. 175–176, 340. The owner records the design independently of class.
function meleeDesigns(
  weight: string, dice: number, rateOfFire: 1 | 2, costEb: number,
): WeaponDefinition[] {
  const weaponTypeId = weight.toLowerCase().replace(" ", "-") + "-melee";
  return ([1, 2] as const).map((handsRequired) => {
    const id = weaponTypeId + "-" + handsRequired + "h";
    return {
      id, name: weight + " Melee Weapon · " + handsRequired + "H", weaponTypeId,
      weaponCategory: "melee", category: "weapon", source: source(175, 176, 340, 342),
      tags: [], costEb, defaultQuality: "standard", handsRequired, exotic: false,
      concealable: weight === "Light", attachmentSlots: 0, ammunitionFeed: { type: "none" },
      attackProfiles: [{
        id: id + "-strike", name: "Strike", mode: "melee", skillId: "melee-weapon",
        rateOfFire, damage: { count: dice, sides: 6 }, ammunitionCost: 0, allowsAimedShot: true,
      }],
    };
  });
}

export const CORE_MELEE = [
  ...meleeDesigns("Light", 1, 2, 50),
  ...meleeDesigns("Medium", 2, 2, 50),
  ...meleeDesigns("Heavy", 3, 2, 100),
  ...meleeDesigns("Very Heavy", 4, 1, 500),
];

// Core pp. 344–345. SMGs share pistol ammunition and both rifles share rifle rounds.
export const CORE_AMMUNITION: AmmunitionDefinition[] = [
  ...CORE_PISTOLS, { id: "slug", name: "Slug" }, { id: "rifle", name: "Rifle" },
].map(({ id, name }) => ({
  id: "basic-" + id, name: "Basic " + name + " Ammo",
  category: "ammunition", tags: [], source: source(94, 344, 345),
  ammunitionTypeId: id, variantId: "basic",
  costEb: 10, unitsPerPurchase: 10, effects: [],
}));

// Core p. 143 and the individual Role Ability headings. No ability execution.
const abilities: Record<CoreRole, [string, string, number]> = {
  rockerboy: ["Rockerboy", "Charismatic Impact", 144],
  solo: ["Solo", "Combat Awareness", 146],
  netrunner: ["Netrunner", "Interface", 147],
  tech: ["Tech", "Maker", 147],
  medtech: ["Medtech", "Medicine", 149],
  media: ["Media", "Credibility", 151],
  exec: ["Exec", "Teamwork", 153],
  lawman: ["Lawman", "Backup", 158],
  fixer: ["Fixer", "Operator", 159],
  nomad: ["Nomad", "Moto", 161],
};

export const CORE_ROLE_DEFINITIONS: RoleDefinition[] = CORE_ROLES.map((id) => {
  const [name, abilityName, page] = abilities[id];
  return { id, name, abilityName, source: source(143, page) };
});
