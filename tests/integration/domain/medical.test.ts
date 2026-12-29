import { expect, it } from "vitest";
import { driver } from "./combat-driver";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { createArmorInstance, createWeaponInstance } from "../../../src/domain/factories";
import type { CombatantInstance } from "../../../src/domain/models";
import { WORKSPACE_CONTENT, WORKSPACE_INDEX } from "../../../src/content/catalog";
import { bodyTable, canDodge, disabledHand, traumaModifiers } from "../../../src/domain/rules/trauma";
import { validateCare, stabilizationDV, stabilizationTask } from "../../../src/domain/combat/medical";

function game(hp = 35, sp = 11, sequence = [3,3,2], configure?: (a: CombatantInstance,b: CombatantInstance) => void) {
  const d = driver(sequence, actors => {
    actors.splice(2);
    const [,b] = actors;
    b.position = { x: 2, y: 7 };
    b.health.hitPoints.current = hp;
    b.inventory.armor[0].currentSP = sp;
    for (const person of actors) {
      person.stats.base.REF = 8;
      person.stats.base.BODY = 8;
      person.skills = [{ skillId: "first-aid", mode: "base", base: 14 }];
      const w = createWeaponInstance(WORKSPACE_INDEX.weapons.get("heavy-pistol")!);
      w.loadedAmmo = [{ ammunitionDefinitionId: "basic-heavy-pistol", quantity: 8 }];
      person.inventory.weapons = [w];
      person.loadout = { activeWeaponId: w.id, hands: [{ hand: "right", equipmentInstanceId: w.id }] };
    }
    configure?.(actors[0],b);
  });
  d.start();
  const map = () => d.read().encounter;
  const b = () => map().combatants[1];
  const turn = () => map().combat.currentTurn!;
  const at = () => ({ actorId: turn().combatantId, turnId: turn().id });
  const pending = () => ({ ...at(), declarationId: map().combat.rangedPending!.declarationId });
  const roll = (x: number,y: number) => ({ ...pending(), type: "consequence" as const,
    step: { kind: "injury-roll" as const, mode: "manual" as const, dice: [x,y] } });
  const apply = (side?: "left"|"right") => ({ ...pending(), type: "consequence" as const,
    step: { kind: "apply-injury" as const, side } });
  function hit(...values: number[]) {
    const weaponId = map().combatants[0].inventory.weapons[0].id;
    d.send({ type: "declare-attack", ...at(), choice: { weaponId, profileId: "heavy-pistol-single-shot",
      target: { type: "combatant", combatantId: b().id }, defense: { type: "range" }, luck: 0 } });
    d.send({ type: "fire", ...at(), declarationId: d.read().session!.pendingAttack!.record.declarationId,
      attack: { mode: "manual", initialRoll: 8 } });
    d.send({ type: "damage", ...pending(), dice: { mode: "manual", values } });
  }
  const acknowledge = () => d.send({ ...pending(), type: "consequence", step: { kind: "mortality" } });
  const death = (face: number) => ({ ...at(), type: "death-save" as const, mode: "manual" as const, face });
  const care = () => ({ type: "declare" as const, check: { task: stabilizationTask(b()),
    actor: { actorId: at().actorId, skillId: "first-aid", isAction: true, mode: "manual" as const, luck: 0, modifiers: [] },
    useSkill: { source: "stabilize" as const, turnId: at().turnId, targetId: b().id },
    opposition: { kind: "difficulty" as const, dv: stabilizationDV(b())! } } });
  function stabilize(initialRoll = 8) {
    d.send(care());
    d.send({ type: "resolve", checkId: d.read().session!.pending!.id, actor: { initialRoll } });
  }
  const save = () => structuredClone(captureRecovery(d.read())!);
  function reload() {
    const before = save();
    const rng = d.random.remaining;
    d.restore(restoreRecovery(JSON.parse(JSON.stringify(before))));
    expect(save()).toEqual(before);
    expect(d.random.remaining).toBe(rng);
  }
  return { ...d, at, b, hit, turn, roll, apply, map, death, care, stabilize, acknowledge, pending, save, reload };
}

it.each(bodyTable.map((entry,i) => [i+2, entry] as const))("applies body result %i once after ordinary damage (p. 187)", (n,entry) => {
  const g = game();
  g.hit(6,6,1);
  const roll = g.roll(Math.min(6,n-1), Math.max(1,n-6));
  g.send(roll);
  g.reload();
  g.reject(roll);
  if (entry.limb) g.reject(g.apply());
  const apply = g.apply(entry.limb ? "right" : undefined);
  g.send(apply);
  g.reject(apply);
  expect(g.b().injuries[0].definitionId).toBe(entry.id);
  expect(g.b().health.hitPoints.current).toBe(28);
  expect(g.b().health.deathSave.basePenalty).toBe(entry.base ?? 0);
  expect(g.b().inventory.armor[0].currentSP).toBe(10);
  expect(disabledHand(g.b(),"right")).toBe(!!entry.disables);
  if (entry.disables) expect(g.b().inventory.weapons[0].droppedAt).toEqual(g.b().position);
  expect(canDodge(g.b())).toBe(n !== 12);
  if (n === 9) expect(traumaModifiers(g.b())[0].scope).toBe("melee-attack");
  if (n === 11) expect(traumaModifiers(g.b(),["right"])[0].value).toBe(-4);
  g.reload();
  g.end();
  expect(g.turn().action.status).toBe(n === 10 ? "spent" : "available");
  expect(g.turn().movement.standard.grantedSquares).toBe(Math.max(1,5-(entry.move ?? 0)));
  g.reload();
});

it("distinguishes crossing mortality from damaging an already mortal target, rolls overlapping injuries independently", () => {
  const g = game(3,0);
  g.hit(1,1,1);
  g.reload();
  g.acknowledge();
  expect(g.b().health.deathSave.accumulatedPenalty).toBe(0);
  g.hit(6,6,1);
  g.reload();
  expect(g.b().health.deathSave.accumulatedPenalty).toBe(1);
  g.send(g.roll(2,2));
  g.send(g.apply());
  g.reload();
  expect(g.map().combat.rangedPending).toMatchObject({ critical: false, extra: true });
  g.send(g.roll(2,2));
  g.reject(g.apply());
  g.reload();
  g.send(g.roll(4,5));
  g.send(g.apply());
  expect(g.b().health.hitPoints.current).toBe(-23);
  expect(g.b().injuries).toHaveLength(2);
  expect(g.b().health.deathSave).toMatchObject({ basePenalty: 1, accumulatedPenalty: 1 });
  g.end();
  g.reload();
  g.send(g.death(5));
  expect(g.b().health.deathSave.accumulatedPenalty).toBe(2);
  g.end(); g.end();
  g.send(g.death(5));
  expect(g.b().health.lifeState).toBe("dead");
  g.reload();
});

it("bonus damage crossing zero does not recursively inflict an injury", () => {
  const g = game(7);
  g.hit(6,6,1);
  g.send(g.roll(5,4)); g.send(g.apply());
  expect(g.b().health.hitPoints.current).toBe(0);
  expect(g.map().combat.rangedPending).toBeUndefined();
  expect(g.b().health.deathSave.accumulatedPenalty).toBe(0);
  g.end();
  expect(g.turn().stage).toBe("start");
});

it("requires one Death Save per mortal turn and gates dead slots (p. 188)", () => {
  const g = game(2,0);
  g.hit(2,2,2); g.acknowledge(); g.end();
  const death = g.death(7);
  g.reject({ ...g.at(), type: "end-turn" });
  g.reject(death,g.read().revision-1);
  g.reload();
  g.send(death);
  g.reject(death);
  expect(g.turn().movement.standard.grantedSquares).toBe(1);
  expect(traumaModifiers(g.b())[0].value).toBe(-4);
  g.reload();
  g.end(); g.end();
  g.send(g.death(10));
  g.reject({ type: "move", ...g.at(), budget: "standard", destination: {x:2,y:8} });
  g.end(); g.end();
  g.reject(g.death(1));
  g.reload();
});

it("automatic injury and save use only injected dice, repeated recovery consumes nothing", () => {
  const g = game(1,0);
  g.hit(6,6,1);
  g.send({ type: "consequence", ...g.pending(), step: { kind: "injury-roll", mode: "automatic" } });
  g.reload(); g.send(g.apply("right")); g.end();
  g.send({ ...g.at(), type: "death-save", mode: "automatic" });
  g.reload();
  expect(g.random.remaining).toBe(0);
  expect(g.b().health.deathSave.lastRoll).toBe(2);
  g.reject({ type:"weapon", ...g.at(), weaponId:g.b().inventory.weapons[0].id,
    handling:{operation:"draw",grip:"right",accessible:true} });
});

it("supports self stabilization, resets accumulated only and wakes at 60 seconds (pp. 222–223)", () => {
  const g = game(3,0);
  g.hit(6,6,1);
  g.send(g.roll(2,2)); g.send(g.apply()); g.end();
  g.send(g.death(2));
  g.stabilize();
  expect(g.b().health).toMatchObject({ consciousness:"unconscious", hitPoints:{current:1},
    deathSave:{basePenalty:1,accumulatedPenalty:0}, stabilization:{unconsciousUntilElapsedSeconds:60} });
  g.reload();
  for (let i=0;i<39;i++) g.end();
  expect(g.map().combat.clock.completedRounds).toBe(20);
  expect(g.b().health.consciousness).toBe("conscious");
  g.reload();
});

it("requires Death Saves while unconscious after renewed damage", () => {
  const g = game(1,0);
  g.hit(1,1,1); g.acknowledge(); g.end(); g.send(g.death(1)); g.end();
  g.stabilize(); g.end(); g.end();
  g.hit(1,1,1); g.acknowledge(); g.end();
  expect(g.b().health.stabilization.stabilized).toBe(false);
  g.send(g.death(2));
  g.reject(g.care());
  g.reload();
});

it.each([[30,10],[10,13]])("stabilizes %i HP at DV %i without healing", (hp,dv) => {
  const g = game(hp);
  expect(stabilizationDV(g.b())).toBe(dv);
  g.reject({...g.care(),check:{...g.care().check, opposition:{kind:"difficulty",dv:1}}});
  g.stabilize();
  expect(g.b().health.hitPoints.current).toBe(hp);
  expect(g.turn().action).toMatchObject({kind:"stabilize"});
  g.reload();
});

it("charges failed self-care and rejects an unchanged strict retry", () => {
  const g = game(1,0);
  g.hit(2,2,2); g.acknowledge(); g.end(); g.send(g.death(1));
  g.stabilize(5);
  expect(g.b().health.stabilization.stabilized).toBe(false);
  expect(g.turn().action.status).toBe("spent");
  g.end(); g.end(); g.send(g.death(1));
  g.reject(g.care());
  g.reload();
});

it("applies movement damage only beyond two actual squares and only at turn end", () => {
  const g = game();
  g.hit(6,6,1); g.send(g.roll(2,3)); g.send(g.apply()); g.end();
  g.send({ type:"move", ...g.at(),budget:"standard",destination:{x:2,y:5} });
  g.end();
  expect(g.b().health.hitPoints.current).toBe(28);
  g.end();
  g.send({ type:"move", ...g.at(),budget:"standard",destination:{x:2,y:8} });
  g.reload(); g.end();
  expect(g.b().health.hitPoints.current).toBe(23);
  g.reload();
});

it("rejects altered injury, penalty and save data", () => {
  const g = game(1,0);
  g.hit(6,6,2); g.send(g.roll(1,3)); g.send(g.apply()); g.end(); g.send(g.death(1));
  const data = g.save();
  data.encounter.combatants[1].health.deathSave.accumulatedPenalty++;
  expect(() => restoreRecovery(data)).toThrow();
  const altered = g.save();
  altered.encounter.combatants[1].injuries[0].definitionId = "broken-arm";
  expect(() => restoreRecovery(altered)).toThrow();
  const save = g.save();
  save.encounter.combat.currentTurn!.startOfTurnResolved=false;
  expect(() => restoreRecovery(save)).toThrow();
});

it("requires clear adjacent access and commits Paramedic with its medical event", () => {
  const g = game(30);
  const blocked = structuredClone(g.map());
  const [actor, patient] = blocked.combatants;
  patient.position = { x: 2, y: 8 };
  const wall = blocked.battlefield.objectLayer.objects.find(o => o.anchor.x === 10 && o.anchor.y === 8)!;
  wall.sections[0].placement = { type: "edge", edge: { from: actor.position!, to: patient.position } };
  expect(() => validateCare(blocked,WORKSPACE_CONTENT,g.care().check)).toThrow(/access/);
  const care = g.care();
  care.check.actor.skillId = "paramedic";
  g.send(care);
  g.send({ type: "resolve", checkId: g.read().session!.pending!.id, actor: { initialRoll: 9 } });
  expect(g.b().health.stabilization.stabilized).toBe(true);
  g.reload();
  const altered = g.save();
  altered.transactions.at(-1)!.events.pop();
  altered.encounter.combat.currentTurn!.action = {status:"available"};
  altered.encounter.combatants[1].health.stabilization = { stabilized:false };
  expect(() => restoreRecovery(altered)).toThrow();
  const far = game(30);
  far.send({ type:"move", ...far.at(), budget:"standard", destination:{x:1,y:9} });
  far.reject(far.care());
});

it("applies Crushed Fingers to the actual grip and marked Action checks only", () => {
  const g = game();
  g.hit(6,6,1); g.send(g.roll(5,6)); g.send(g.apply("right")); g.end();
  for (const hand of ["left","right"] as const) {
    const {check} = g.care();
    g.send({type:"declare", check:{ ...check, actor:{ ...check.actor, hand } }});
    const lock = g.read().session!.pending!;
    expect(lock.actor.modifiers.total).toBe(hand === "right" ? -4 : 0);
    g.send({type:"cancel-check",checkId:lock.id});
  }
  g.send({type:"declare-attack",...g.at(),choice:{weaponId:g.b().inventory.weapons[0].id,
    profileId:"heavy-pistol-single-shot",target:{type:"combatant",combatantId:g.ids[0]},defense:{type:"range"},luck:0}});
  g.send({type:"fire",...g.at(),declarationId:g.read().session!.pendingAttack!.record.declarationId,
    attack:{mode:"manual",initialRoll:9}});
  expect(g.map().combat.rangedPending).toBeUndefined(); // REF 8 + 9 - 4 ties DV 13
  g.reload();
});

it("drops an entire two-handed weapon when one arm breaks", () => {
  const g = game(35,11,[],(_,b) => {
    const rifle = createWeaponInstance(WORKSPACE_INDEX.weapons.get("assault-rifle")!);
    b.inventory.weapons = [rifle];
    b.loadout.activeWeaponId = rifle.id;
    b.loadout.hands = (["left","right"] as const).map(hand => ({hand,equipmentInstanceId:rifle.id}));
  });
  g.hit(6,6,1); g.send(g.roll(3,3)); g.send(g.apply("left"));
  expect(g.b().loadout).toMatchObject({hands:[], activeWeaponId:null});
  expect(g.b().inventory.weapons[0].droppedAt).toEqual(g.b().position);
  g.reload();
});

it("gates melee and reactive Evasion after leg loss but permits ranged DV", () => {
  const g = game(35,11,[],a => {
    const blade = createWeaponInstance(WORKSPACE_INDEX.weapons.get("medium-melee-1h")!);
    a.inventory.weapons.push(blade);
    a.loadout.hands.push({hand:"left",equipmentInstanceId:blade.id});
  });
  g.hit(6,6,1); g.send(g.roll(6,6)); g.send(g.apply("left"));
  for (const weapon of g.map().combatants[0].inventory.weapons) {
    g.reject({type:"declare-attack",...g.at(),choice:{weaponId:weapon.id,
      profileId:WORKSPACE_INDEX.weapons.get(weapon.definitionId)!.attackProfiles[0].id,
      target:{type:"combatant",combatantId:g.b().id},defense:{type:"evasion",luck:0},luck:0}});
  }
  g.hit(1,2,3);
  g.reload();
});

it("blocked ordinary damage against a mortal target adds no injury or penalty", () => {
  const g = game(1);
  g.hit(5,5,2); g.acknowledge();
  g.hit(1,1,1);
  expect(g.map().combat.rangedPending).toBeUndefined();
  expect(g.b().health.deathSave.accumulatedPenalty).toBe(0);
  g.reload();
});

it("applies direct bonus through stopping armor without ablation (p. 187)", () => {
  const g = game(35,11,[],(_,b) => {
    const armor = createArmorInstance(WORKSPACE_INDEX.armor.get("metalgear")!, "body");
    armor.equipped = true;
    b.inventory.armor = [armor];
  });
  const sp = g.b().inventory.armor[0].currentSP;
  g.hit(6,6,1); g.reload();
  g.send(g.roll(2,2)); g.send(g.apply());
  expect(g.b().health.hitPoints.current).toBe(30);
  expect(g.b().inventory.armor[0].currentSP).toBe(sp);
  g.reload();
});

it("keeps reactive Evasion free of the mortal Action penalty", () => {
  const g = game(1,0,[],(_,b) => { b.stats.base.DEX = 8; });
  g.hit(1,1,1); g.acknowledge();
  g.send({ type:"declare-attack", ...g.at(), choice:{
    weaponId:g.map().combatants[0].inventory.weapons[0].id, profileId:"heavy-pistol-single-shot",
    target:{ type:"combatant",combatantId:g.b().id }, defense:{type:"evasion",luck:0}, luck:0 } });
  g.send({ type:"fire",...g.at(),declarationId:g.read().session!.pendingAttack!.record.declarationId,
    attack:{mode:"manual",initialRoll:8},evasion:{mode:"manual",initialRoll:8}});
  expect(g.map().combat.rangedPending).toBeUndefined();
  g.reload();
});

it("Spinal Injury denies one Action only, retaining movement and the base penalty", () => {
  const g = game();
  g.hit(6,6,1); g.send(g.roll(5,5)); g.send(g.apply());
  g.end(); g.reject(g.care());
  g.send({type:"move", ...g.at(), budget:"standard",destination:{x:2,y:6}});
  g.end(); g.end();
  expect(g.turn().action.status).toBe("available");
  expect(g.b().health.deathSave.basePenalty).toBe(1);
  g.reload();
});

it("a natural 10 fails even when below effective BODY", () => {
  const g = game(1,0,[],(_,b) => { b.stats.base.BODY = 12; });
  g.hit(1,1,1); g.acknowledge(); g.end();
  g.send(g.death(10));
  expect(g.b().health.lifeState).toBe("dead");
  g.reload();
});
