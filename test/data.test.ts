import assert from 'node:assert/strict';
import { test } from 'node:test';
import { E, F, O, T, alive, byId, cur, fac, pos, when } from '../src/app/data.ts';

test('全年月で、表示中の拠点の勢力と位置が決まる', () => {
  for (let t = T(58); t <= T(153, 12); t++) {
    for (const o of O.filter((o) => alive(o, t))) {
      assert.ok(F[fac(o, t)], `${o.id} ${t}`);
      assert.ok(pos(o, t).every(Number.isFinite), `${o.id} ${t}`);
    }
  }
});

test('id は重複せず、変遷と移動は年月順に並ぶ', () => {
  assert.equal(new Set(O.map((o) => o.id)).size, O.length);
  for (const o of O) {
    const ts = o.s.map((s) => s[0]);
    assert.deepEqual(
      ts,
      [...ts].sort((a, b) => a - b),
      o.id,
    );
    if (Array.isArray(o.p[0])) {
      const ps = (o.p as [number, number, number][]).map((p) => p[0]);
      assert.deepEqual(
        ps,
        [...ps].sort((a, b) => a - b),
        o.id,
      );
    }
  }
});

test('出来事は年月順で、指す拠点がその時点の地図にある', () => {
  E.forEach((e, i) => {
    if (i) assert.ok(E[i - 1].t < e.t, e.n);
    const o = byId(e.o);
    assert.ok(o && alive(o, e.t), e.n);
  });
});

test('ソロモンは0079年12月に連邦のコンペイトウになる', () => {
  const o = byId('solomon')!;
  assert.equal(fac(o, T(79, 11)), 'zeon');
  assert.equal(fac(o, T(79, 12)), 'fed');
  assert.match(cur(o, T(79, 12))[1], /コンペイトウ/);
});

test('エンジェル・ハイロゥは0153年6月にサイド2から地球の近くへ移る', () => {
  const o = byId('angel')!;
  const far = (t: number) => Math.hypot(...pos(o, t));
  assert.ok(far(T(153, 5)) > 80);
  assert.ok(far(T(153, 6)) < 12);
});

test('カイラスギリーは0153年4月にリガ・ミリティアの手に渡る', () => {
  const o = byId('kailas')!;
  assert.equal(fac(o, T(153, 3)), 'zan');
  assert.equal(fac(o, T(153, 4)), 'league');
});

test('月が不明な年月は年だけを表示する', () => {
  assert.equal(when(T(69)), '0069年');
  assert.equal(when(T(149)), '0149年');
  assert.equal(when(T(79, 1)), '0079.1');
  assert.equal(when(T(78, 10)), '0078.10');
});

test('サイド3は0069年に公国になる', () => {
  const o = byId('s3')!;
  assert.match(cur(o, T(68, 12))[1], /共和国/);
  assert.match(cur(o, T(69))[1], /公国/);
});
