import type {
  AmmunitionDefinition, ArmorDefinition, ContentSource, CoreRole,
  RoleDefinition, SkillCategory, SkillDefinition, StatKey, WeaponDefinition,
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

// Core pp. 94, 341–342, 344–345. Catalog values only.
function pistol(
  id: string, name: string, capacity: number, dice: number,
  rateOfFire: 1 | 2, concealable: boolean, costEb: number,
): WeaponDefinition {
  return {
    id, name, weaponTypeId: id, weaponCategory: "ranged", category: "weapon",
    source: source(94, 170, 341, 342, 344), tags: [], costEb,
    defaultQuality: "standard", handsRequired: 1, exotic: false,
    concealable, attachmentSlots: 3,
    ammunitionFeed: { type: "magazine", capacity, compatibleAmmoTypeIds: [id] },
    attackProfiles: [{
      id: id + "-single-shot", name: "Single Shot", mode: "single-shot",
      skillId: "handgun", rateOfFire, damage: { count: dice, sides: 6 },
      ammunitionCost: 1, allowsAimedShot: true, compatibleAmmoTypeIds: [id],
    }],
  };
}

export const CORE_PISTOLS = [
  pistol("medium-pistol", "Medium Pistol", 12, 2, 2, true, 50),
  pistol("heavy-pistol", "Heavy Pistol", 8, 3, 2, true, 100),
  pistol("very-heavy-pistol", "Very Heavy Pistol", 8, 4, 1, false, 100),
];

export const CORE_AMMUNITION: AmmunitionDefinition[] = CORE_PISTOLS.map((weapon) => ({
  id: "basic-" + weapon.id, name: "Basic " + weapon.name + " Ammo",
  category: "ammunition", tags: [], source: source(94, 344, 345),
  ammunitionTypeId: weapon.weaponTypeId, variantId: "basic",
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
