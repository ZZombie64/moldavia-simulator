import * as THREE from 'three';
import { CITY_SEED, L, NAVI_SHORE_X, gangSeed, type GangState } from '@game/shared';
import type { Loot } from '../../items/loot';
import type { Net } from '../../net/net';
import type { City } from '../../world/city/city';
import { createMapModel, naviHtml, tipsFor, tipsHtml } from '../mapModel';

/** il seme del bottino della notte che viene (come lo calcola il server) */
const lootSeedFor = (gang: GangState) => gangSeed(CITY_SEED, gang);
type Drawn = Parameters<ReturnType<typeof createMapModel>['update']>[0];

/** La mappa di carta in mano: due fogli (quartiere e Navi) e, accanto, il foglietto delle soffiate. */
export function createPaperMap({
  net,
  city,
  loot,
  camera,
  isDay,
}: {
  net: Net;
  city: City;
  loot: Loot;
  camera: THREE.Camera;
  isDay: boolean;
}) {
  const gang = net.lobby.gang;
  let tips = tipsFor(gang, isDay ? lootSeedFor(gang) : net.world.lootSeed, loot.apartments());
  const mapOpts = { overlay: true, seed: isDay ? lootSeedFor(gang) : net.world.lootSeed };
  // due fogli: il quartiere e, passata la riva del lago, Navi
  const quarterMap = createMapModel(city, 0.53, mapOpts);
  const naviMap = createMapModel(city, 0.53, { ...mapOpts, navi: true });
  let handMap = quarterMap;
  // grande quasi quanto lo schermo e dritta, un po' a destra: a sinistra sta l'elenco delle soffiate
  for (const m of [quarterMap, naviMap]) {
    m.group.position.set(0.15, -0.7, -0.4);
    m.group.visible = false;
    camera.add(m.group);
  }
  const mapNotes = document.getElementById('map-notes')!;
  let notesOn = false;
  let notesNavi = false;
  let mapUp = 0;

  return {
    get visible() {
      return handMap.group.visible;
    },
    /** di giorno le soffiate cambiano con gli acquisti: si rileggono quando la si apre */
    refresh() {
      tips = tipsFor(net.lobby.gang, lootSeedFor(net.lobby.gang), loot.apartments());
    },
    /** la tira su e giù, e scambia il foglio passata la riva del lago */
    raise(dt: number, open: boolean, awake: boolean, feet: THREE.Vector3) {
      mapUp += ((open ? 1 : 0) - mapUp) * Math.min(1, dt * 10);
      const inNavi = feet.x > NAVI_SHORE_X;
      const sheet = inNavi ? naviMap : quarterMap;
      if (sheet !== handMap) {
        handMap.group.visible = false;
        handMap = sheet;
      }
      handMap.group.visible = mapUp > 0.02;
      handMap.group.position.y = -0.7 + mapUp * 0.69;
      const notes = open && awake;
      if (notes !== notesOn || (notes && inNavi !== notesNavi)) {
        notesOn = notes;
        notesNavi = inNavi;
        if (notes)
          mapNotes.querySelector('div')!.innerHTML = inNavi
            ? naviHtml(tips)
            : tipsHtml(tips, isDay ? net.lobby.gang : gang);
        mapNotes.querySelector('h3')!.textContent = inNavi
          ? 'NAVI'
          : L('SOFFIATE', 'TIPS', 'CHIVATAZOS');
        mapNotes.classList.toggle('hidden', !notes);
        // con tante soffiate il foglietto si stringe, per stare tutto nello schermo
        // e se la finestra è bassa se ne va la legenda: le soffiate contano di più
        mapNotes.classList.remove('many', 'low');
        for (const c of ['many', 'low'])
          if (notes && mapNotes.scrollHeight > mapNotes.clientHeight) mapNotes.classList.add(c);
      }
    },
    draw(now: Omit<Drawn, 'tips'>, t: number) {
      handMap.update({ ...now, tips }, t);
    },
    dispose() {
      mapNotes.classList.add('hidden');
      camera.remove(quarterMap.group, naviMap.group);
      quarterMap.dispose();
      naviMap.dispose();
    },
  };
}
