import { expect, it } from "vitest";
import { driver } from "./combat-driver";
import { captureRecovery, restoreRecovery } from "../../../src/services/persistence/recovery";
import { createAmmunitionStack, createWeaponInstance } from "../../../src/domain/factories";
import { WORKSPACE_INDEX } from "../../../src/content/catalog";
import type { RuleMode } from "../../../src/domain/models";

function game(mode: RuleMode, poor = false) {
  const d = driver([], actors => {
    actors.splice(2);
    actors[1].position = {x:2,y:7};
    const a = actors[0];
    a.stats.base.REF = 8;
    a.stats.base.MOVE = 6;
    const pistol = createWeaponInstance(WORKSPACE_INDEX.weapons.get("heavy-pistol")!);
    pistol.quality = poor ? "poor" : "standard";
    pistol.loadedAmmo = [{ammunitionDefinitionId:"basic-heavy-pistol", quantity:2}];
    a.inventory.weapons = [pistol];
    a.inventory.ammunition = [createAmmunitionStack(WORKSPACE_INDEX.ammunition.get("basic-heavy-pistol")!,3)];
    a.loadout = {activeWeaponId:pistol.id,hands:[{hand:"right",equipmentInstanceId:pistol.id}]};
  });
  const map = () => d.read().encounter;
  const wall = map().battlefield.objectLayer.objects.find(o=>o.anchor.x===10 && o.anchor.y===8)!;
  wall.sections[0].cover!.hitPoints.current=5;
  const cover = {type:"object" as const,objectId:wall.id,sectionId:wall.sections[0].id};
  d.start(mode);
  const actor = () => map().combatants[0];
  const weapon = () => actor().inventory.weapons[0];
  const at = () => ({actorId:actor().id,turnId:map().combat.currentTurn!.id});
  const save = () => structuredClone(captureRecovery(d.read())!);
  function reload() {
    const before=save();
    d.restore(restoreRecovery(JSON.parse(JSON.stringify(before))));
    expect(save()).toEqual(before);
  }
  const move = (x:number,budget:"standard"|"run"="standard") =>
    ({type:"move" as const,...at(),destination:{x,y:8},budget});
  function shoot() {
    d.send({type:"declare-attack",...at(),choice:{weaponId:weapon().id,profileId:"heavy-pistol-single-shot",
      target:cover,defense:{type:"range"},luck:0}});
    d.send({type:"fire-cover",...at(),declarationId:d.read().session!.pendingAttack!.record.declarationId,
      attack:{mode:"manual",initialRoll:poor?1:10,additionalRoll:5}});
  }
  return {...d,map,actor,weapon,at,save,reload,move,shoot};
}

it("recovers on the destroyed section after a breach, Run and conclusion (Core pp. 169, 182)",()=>{
  const g=game("strict");
  g.shoot();
  g.send({type:"damage",...g.at(),declarationId:g.map().combat.rangedPending!.declarationId,dice:{mode:"manual",values:[5,5,5]}});
  g.send({type:"forgo-attack",...g.at()});g.end();g.end();
  g.send(g.move(6));g.send({type:"run",...g.at()});g.send(g.move(10,"run"));
  g.reload();
  g.send({type:"pause"});g.reload();g.send({type:"resume"});
  g.send({type:"complete",outcome:"victory"});g.reload();
  expect(g.actor().position).toEqual({x:10,y:8});
});

for (const mode of ["strict","assisted","sandbox"] as const) {
  it(mode + " preserves a Poor malfunction, partial reload, clearing and hard restrictions",()=>{
    const g=game(mode,true);
    g.shoot();g.reload();
    expect(g.weapon().malfunctioned).toBe(true);
    const reload=()=>({type:"weapon" as const,...g.at(),weaponId:g.weapon().id,
      handling:{operation:"reload" as const,ammunitionId:"basic-heavy-pistol"}});
    g.reject(reload());g.end();g.end();
    const rev=g.read().revision;
    g.send(reload());g.reload();g.reject(reload(),rev);
    expect(g.weapon().loadedAmmo[0].quantity).toBe(4);
    expect(g.actor().inventory.ammunition).toHaveLength(0);
    g.end();g.end();g.reject(reload());
    g.send({type:"weapon",...g.at(),weaponId:g.weapon().id,handling:{operation:"clear-malfunction"}});
    g.reload();
    expect(g.weapon()).toMatchObject({malfunctioned:false,quality:"poor"});
  });

  it(mode + " enforces retries and preserves the override audit across reload (Core p. 130)",()=>{
    const g=game(mode);
    const check={task:"Locate target",actor:{actorId:g.ids[0],skillId:"perception",mode:"manual" as const,
      modifiers:[],isAction:false,luck:0},opposition:{kind:"difficulty" as const,dv:24}};
    const declare={type:"declare" as const,check};
    const roll=()=>g.send({type:"resolve",checkId:g.read().session!.pending!.id,actor:{initialRoll:2}});
    g.send(declare);roll();g.reload();
    if(mode!=="sandbox") g.reject(declare);
    const reason={...declare,check:{...check,overrideReason:"Owner adjudication"}};
    if(mode==="strict") {
      g.reject(reason);
      g.send({...declare,check:{...check,improvedOdds:"Better view",actor:{...check.actor,modifiers:[{source:"Better view",value:1}]}}});
    } else g.send(mode==="assisted"?reason:declare);
    roll();g.reload();
    const data=g.save();
    const overrides=data.transactions.flatMap(t=>t.events).filter(e=>e.type==="rule.overridden");
    expect(overrides).toHaveLength(mode==="strict"?0:1);
    if(mode!=="strict") {
      expect(overrides[0].payload.override.authorization).toBe(mode==="sandbox"?"sandbox-policy":"explicit-override");
      overrides[0].payload.override.reason="unrelated";
      expect(()=>restoreRecovery(data)).toThrow();
    }
  });
}

it.each(["path","balance","grant"])("rejects an inconsistent movement %s after Run",issue=>{
  const g=game("strict");
  g.send(g.move(4));g.send({type:"run",...g.at()});g.reload();
  const data=g.save();
  const events=data.transactions.flatMap(t=>t.events);
  const move=events.find(e=>e.type==="movement.resolved")!.payload.result;
  if(issue==="path") move.path.positions.splice(1,1);
  if(issue==="balance") move.movementRemaining=99;
  if(issue==="grant") {
    events.find(e=>e.type==="action.resolved")!.payload.runGranted=12;
    data.encounter.combat.currentTurn!.movement.run!.grantedSquares=12;
  }
  expect(()=>restoreRecovery(data)).toThrow();
});
