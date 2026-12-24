// Le lingue: ogni testo c'è in tutte e tre, e le traduzioni tengono gli stessi pezzi variabili. (Che L e tl abbiano
// tutte le lingue lo controlla già il compilatore.)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import {
  CAR_PARTS,
  GROCERIES,
  HEIST_ROLE_INFO,
  ITEMS,
  L,
  LANGS,
  ROLE_INFO,
  ROOM_NAME,
  T,
  TROPHIES,
  pick,
  setLang,
  tl,
} from '@game/shared';

afterEach(() => setLang('it'));

test('nella pagina chi ha l’inglese ha anche lo spagnolo', () => {
  const page = readFileSync(new URL('../../client/index.html', import.meta.url), 'utf8');
  const tags = page.match(/<[a-z][^>]*>/g)!;
  const some = tags.filter((t) => /\sdata-e[ns]=/.test(t));
  assert.ok(some.length > 40);
  for (const t of some)
    assert.ok(/\sdata-en="[^"]+"/.test(t) && /\sdata-es="[^"]+"/.test(t), `manca una lingua: ${t}`);
});

test('T dà tutte le lingue, e pick sceglie', () => {
  const t = T(() => L('uno', 'one', 'un'));
  assert.deepEqual(t, { it: 'uno', en: 'one', es: 'un' });
  for (const l of LANGS) {
    setLang(l);
    assert.equal(pick(t), t[l]);
  }
  const o = tl({ name: 'Pinze', price: 1 }, { name: 'Pliers' }, { name: 'Alicates' });
  setLang('es');
  assert.equal(o.name, 'Alicates');
});

test('oggetti, pezzi, ruoli e trofei hanno un nome in ogni lingua', () => {
  for (const l of LANGS) {
    setLang(l);
    for (const table of [ITEMS, GROCERIES, ROLE_INFO, TROPHIES, CAR_PARTS])
      for (const [id, o] of Object.entries(table) as [string, { name: string }][])
        assert.ok(o.name?.length > 1, `${l}: ${id}`);
    for (const r of Object.values(HEIST_ROLE_INFO)) assert.ok(pick(r.name) && pick(r.does));
    for (const r of Object.values(ROOM_NAME)) assert.ok(pick(r));
  }
});
