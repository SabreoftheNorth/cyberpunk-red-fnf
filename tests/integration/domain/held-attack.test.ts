import { expect, it } from "vitest";
import { driver } from "./combat-driver";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { createWeaponInstance } from "../../../src/domain/factories";
import { WORKSPACE_INDEX } from "../../../src/content/catalog";
import type { AttackChoice } from "../../../src/domain/combat/contracts";

// Core pp. 127, 169. A held attack spends the reservation, never the interrupted budget.
function game(hp = 35, rounds = 4, poor = false, breach = false, pistol = "heavy-pistol") {
  const d = driver([8,3,3,3,3], actors => {
    actors.splice(3);
    actors[1].position = {x:2,y:7};
    actors[1].health.hitPoints.current = hp;
    for (const a of actors) {
      a.stats.base.REF = a.stats.base.DEX = 8;
      a.stats.base.MOVE = 5;
      a.inventory.armor = [];
      a.luck = {available:true,maximum:5,remaining:5};
      const gun = createWeaponInstance(WORKSPACE_INDEX.weapons.get(pistol)!);
      if (poor) gun.quality = "poor";
      gun.loadedAmmo = [{ammunitionDefinitionId:"basic-"+pistol,quantity:rounds}];
      const blade = createWeaponInstance(WORKSPACE_INDEX.weapons.get("medium-melee-1h")!);
      a.inventory.weapons=[gun,blade];
      a.loadout={activeWeaponId:gun.id,hands:[{hand:"right",equipmentInstanceId:gun.id},{hand:"left",equipmentInstanceId:blade.id}]};
    }
  });
  if (breach) d.read().encounter.battlefield.objectLayer.objects.find(o => o.anchor.x === 10 && o.anchor.y === 8)!.sections[0].cover!.hitPoints.current=5;
  d.start();
  const map = () => d.read().encounter;
  const combat = () => map().combat;
  const turn = () => combat().currentTurn!;
  const actor = (i=0) => map().combatants[i];
  const at = (actorId=turn().combatantId) => ({actorId,turnId:turn().id});
  const owner = () => at(d.ids[0]);
  const gun = actor().inventory.weapons[0].id, blade = actor().inventory.weapons[1].id;
  const target = {type:"combatant" as const,combatantId:d.ids[1]};
  const hold = (slot=0,reservedWeapons=[gun,blade]) => ({type:"hold" as const,...at(),
    action:{kind:"attack" as const,reservedWeapons,target}, trigger:slot ?
      {type:"initiative-position" as const,initiativePosition:slot} : {type:"event" as const,description:"Moves"}});
  const held = () => ({...at(),heldId:combat().heldActions[0].id});
  const trigger = () => d.send({type:"trigger",...held()});
  const declare = (patch:Partial<AttackChoice>={}) => ({type:"declare-attack" as const,...owner(),
    choice:{weaponId:gun,profileId:pistol+"-single-shot",target,defense:{type:"range" as const},luck:1,...patch}});
  const melee = () => declare({weaponId:blade,profileId:WORKSPACE_INDEX.weapons.get("medium-melee-1h")!.attackProfiles[0].id,
    defense:{type:"evasion",luck:1}});
  const locked = () => ({...owner(),declarationId:d.read().session!.pendingAttack!.record.declarationId});
  const fire = (face=8) => {
    d.send(declare());
    d.send({type:"fire",...locked(),attack:{mode:"manual",initialRoll:face,...(face===1?{additionalRoll:5}:{})}});
  };
  const paid = () => ({...owner(),declarationId:combat().rangedPending!.declarationId});
  const damage = (...values:number[]) => ({type:"damage" as const,...paid(),dice:{mode:"manual" as const,values}});
  const save = () => structuredClone(captureRecovery(d.read())!);
  function reload() {
    const before = save();
    d.restore(restoreRecovery(JSON.parse(JSON.stringify(before))));
    expect(save()).toEqual(before);
  }
  const move = (y:number,budget:"standard"|"run"="standard") =>
    ({type:"move" as const,...at(),budget,destination:{x:2,y}});
  return {...d,hold,held,trigger,declare,fire,damage,melee,locked,paid,at,owner,turn,combat,actor,gun,blade,save,reload,move};
}

it("recovers a mixed ROF interruption across locks, damage and explicit resume", () => {
  const g=game();
  g.send(g.hold(2)); g.reload(); g.end(); g.reload();
  const interrupted=structuredClone(g.turn());
  g.reject(g.move(6)); g.reject({type:"end-turn",...g.at()});
  g.send(g.melee()); g.send({type:"cancel-attack",...g.locked()});
  g.reload();
  g.send(g.melee());
  g.send({type:"strike",...g.locked(),attack:{mode:"manual",initialRoll:8},evasion:{mode:"manual",initialRoll:3}});
  g.reload();
  const damage=g.damage(3,3);
  g.reject({type:"forgo",...g.held()});
  g.send(damage); g.reject(damage); g.reload();
  expect(g.actor(1).luck.remaining).toBe(4);
  g.fire(); g.reload(); g.send(g.damage(2,2,2)); g.reload();
  g.reject(g.declare());
  g.send({type:"execute-held",...g.held()});
  expect(g.turn()).toEqual(interrupted);
  expect(g.actor().luck.remaining).toBe(3);
  expect(g.actor().inventory.weapons[0].loadedAmmo[0].quantity).toBe(3);
  expect(g.actor(1).health.hitPoints.current).toBe(23);
  g.reload();
});

it("preserves paid steps and caps both pools on mortal injury, save next turn only", () => {
  const g=game(5);
  g.send(g.hold()); g.end(); g.send(g.move(5)); g.send({type:"run",...g.at()});
  g.send(g.move(4,"run")); g.trigger(); g.fire(); g.send(g.damage(6,6,1)); g.reload();
  g.send({type:"consequence",...g.paid(),step:{kind:"injury-roll",mode:"manual",dice:[5,5]}});
  g.reload(); g.send({type:"consequence",...g.paid(),step:{kind:"apply-injury"}});
  g.reload(); g.send({type:"forgo",...g.held()});
  expect(g.turn().movement).toMatchObject({standard:{spentSquares:2,closed:true},run:{spentSquares:1,closed:true}});
  expect(g.actor(1).injuries[0].inflictedByCombatantId).toBe(g.ids[0]);
  expect(g.turn().stage).toBe("acting");
  g.reject(g.move(5)); g.reload();
  g.end();g.end();g.end();
  expect(g.turn()).toMatchObject({stage:"start",action:{status:"spent"}});
  g.reload();
});

it("rejects replacement targets, weapons, actors, premature finish and stale inputs", () => {
  const g=game();
  g.reject(g.hold(2,[g.gun,g.gun]));g.reject(g.hold(2,["absent"]));
  g.send(g.hold(2,[g.gun]));g.end();
  g.reject(g.melee());g.reject(g.declare({target:{type:"combatant",combatantId:g.ids[2]}}));
  g.reject({...g.declare(),...g.at()});g.reject(g.declare(),g.read().revision-1);
  g.reject({type:"execute-held",...g.held()});
  g.send({type:"forgo",...g.held()});g.reject(g.declare());g.reload();
});

it.each([true,false])("revalidates after malfunction or empty magazine, poor=%s",poor=>{
  const g=game(35,poor?4:1,poor);
  g.send(g.hold(2));g.end();g.fire(poor?1:2);g.reload();
  g.reject(g.declare());g.send({type:"forgo",...g.held()});g.reload();
  expect(g.turn().action.status).toBe("available");
});

it("expires unused holds and rejects altered reservation history",()=>{
  const g=game();
  g.send(g.hold());g.end();g.end();g.end();g.reload();
  expect(g.combat().heldActions[0].status).toBe("expired");
  const save=g.save();
  save.encounter.combat.heldActions[0].intendedAction.reservedWeapons=[g.blade];
  expect(()=>restoreRecovery(save)).toThrow();
});

it("rechecks melee distance after movement and rejects corrupted held capacity",()=>{
  const g=game();
  g.send(g.hold());g.end();g.send(g.move(5));g.trigger();g.reject(g.melee());
  g.fire(2);g.reload();
  const save=g.save();
  save.encounter.combat.pendingHeldAction!.attack!.action={status:"available"};
  expect(()=>restoreRecovery(save)).toThrow();
});

it("two due holds respect owner order and recheck a forced drop before the second hold",()=>{
  const g=game();
  g.send(g.hold(3));g.end();
  const weapon=g.actor(1).inventory.weapons[0];
  g.send({...g.hold(3),action:{kind:"attack",target:{type:"combatant",combatantId:g.ids[0]},reservedWeapons:[weapon.id]}});
  g.end();g.reload();
  expect(g.combat().pendingHeldAction).toBeNull();
  g.trigger();g.fire();g.send(g.damage(6,6,1));
  g.send({type:"consequence",...g.paid(),step:{kind:"injury-roll",mode:"manual",dice:[1,1]}});
  g.send({type:"consequence",...g.paid(),step:{kind:"apply-injury",side:"right"}});
  g.send({type:"forgo",...g.held()});g.reload();
  const heldId=g.combat().heldActions[1].id;
  expect(g.combat().pendingHeldAction?.heldActionId).toBe(heldId);
  g.reject({...g.declare({weaponId:weapon.id,target:{type:"combatant",combatantId:g.ids[0]}}),actorId:g.ids[1]});
  g.send({type:"forgo",...g.at(),heldId});g.reload();
});

it("restricts fire to the exact reserved cover section and rejects a destroyed section",()=>{
  const g=game(35,4,false,true);
  const wall=g.read().encounter.battlefield.objectLayer.objects.find(o=>o.anchor.x===10 && o.anchor.y===8)!;
  const target={type:"object" as const,objectId:wall.id,sectionId:wall.sections[0].id};
  g.send({...g.hold(2),action:{kind:"attack",target,reservedWeapons:[g.gun]}});
  g.end();g.reject(g.declare());g.send(g.declare({target}));
  g.send({type:"fire-cover",...g.locked(),attack:{mode:"manual",initialRoll:10,additionalRoll:5}});
  g.reload();g.send(g.damage(6,6,1));g.reload();g.reject(g.declare({target}));
  g.send({type:"forgo",...g.held()});g.reload();
});

it("keeps the active actor's partially spent ROF separate during an event interruption",()=>{
  const g=game();
  g.send(g.hold());g.end();
  const shoot=()=>{
    g.send({...g.declare({weaponId:g.actor(1).inventory.weapons[0].id,target:{type:"combatant",combatantId:g.ids[0]}}),...g.at()});
    g.send({type:"fire",...g.locked(),...g.at(),attack:{mode:"manual",initialRoll:2}});
  };
  shoot();
  const before=structuredClone(g.turn());
  g.trigger();g.fire(2);g.reload();g.fire(2);g.reload();
  g.send({type:"execute-held",...g.held()});
  expect(g.turn()).toEqual(before);
  shoot();g.reload();
  expect(g.turn().action.status).toBe("spent");
});

it("can abandon an unresolved injury in an interruption without advancing the queue",()=>{
  const g=game();
  g.send(g.hold(2));g.end();g.fire();g.send(g.damage(6,6,1));
  g.send({type:"abandon"});g.reload();
  expect(g.combat().pendingHeldAction).toBeNull();
});

it("prevents reuse of a held weapon dropped after reserving",()=>{
  const g=game();
  g.send(g.hold(2));
  g.send({type:"weapon",...g.at(),weaponId:g.gun,handling:{operation:"drop"}});
  g.end();g.reject(g.declare());g.reload();
  g.send(g.melee());g.send({type:"cancel-attack",...g.locked()});
  g.send({type:"forgo",...g.held()});g.reload();
});

it("one ROF 1 attack consumes the reservation and recovery never consumes injected dice",()=>{
  const g=game(35,4,false,false,"very-heavy-pistol");
  g.send(g.hold(2));g.end();
  g.send(g.declare());
  g.send({type:"fire",...g.locked(),attack:{mode:"automatic"}});
  g.reload();expect(g.random.remaining).toBe(4);
  g.send({type:"damage",...g.paid(),dice:{mode:"automatic"}});
  g.reload();expect(g.random.remaining).toBe(0);
  g.reject(g.melee());g.reject({type:"forgo",...g.held()});
  g.send({type:"execute-held",...g.held()});g.reload();
});

it("rejects a ROF 1 follow-up and survives pause between eligible attacks",()=>{
  const g=game(35,4,false,false,"very-heavy-pistol");
  g.send(g.hold(2));g.end();g.send(g.melee());
  g.send({type:"strike",...g.locked(),attack:{mode:"manual",initialRoll:2},evasion:{mode:"manual",initialRoll:8}});
  g.send({type:"pause"});g.reload();g.reject(g.melee());g.send({type:"resume"});
  g.reject(g.declare());g.send(g.melee());
  expect(captureRecovery(g.read())).toBeNull();
  g.send({type:"cancel-attack",...g.locked()});g.reload();
});

it("a queue-position mortal hit leaves the interrupted turn open until its next start",()=>{
  const g=game(3);
  g.send(g.hold(2));g.end();g.fire();g.send(g.damage(1,1,1));
  g.send({type:"consequence",...g.paid(),step:{kind:"mortality"}});
  g.send({type:"forgo",...g.held()});g.reload();
  expect(g.turn().stage).toBe("acting");
  g.reject({type:"death-save",...g.at(),mode:"manual",face:2});
  g.end();g.end();g.end();g.reload();
  expect(g.turn().stage).toBe("start");
});
