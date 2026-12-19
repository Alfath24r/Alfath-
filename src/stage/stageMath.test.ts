import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calcTruckPayload,
  getD0Transform,
  getFloorHeightAt,
  snapAndClampPos,
  validateSerializedState,
} from './stageMath';
import { ACT_ORDER, ACTS, ACTOR_DEFS } from './data';

test('getFloorHeightAt returns correct elevation per zone', () => {
  assert.equal(getFloorHeightAt(2.2, -1.0), 0.2); // Omah Gandok
  assert.equal(getFloorHeightAt(-0.5, -1.0), 0.1); // Ruang tamu
  assert.equal(getFloorHeightAt(-4.5, 3.0), 0.0); // Auditorium floor
});

test('snapAndClampPos snaps to 10cm grid and clamps stage bounds', () => {
  const snapped = snapAndClampPos(0.14, -0.26, true);
  assert.equal(snapped.x, 0.1);
  assert.equal(snapped.z, -0.3);
  assert.equal(snapped.y, 0.1);

  const clamped = snapAndClampPos(99, -99, false);
  assert.equal(clamped.x, 4.5);
  assert.equal(clamped.z, -3.0);
});

test('getD0Transform distinguishes serong 45deg and lurus layouts', () => {
  const serong = getD0Transform('serong');
  const lurus = getD0Transform('lurus');
  assert.equal(serong.cornerPostVisible, true);
  assert.ok(Math.abs(serong.d0RotY - Math.PI / 4) < 0.0001);
  assert.equal(lurus.cornerPostVisible, false);
  assert.equal(lurus.d0RotY, 0);
});

test('calcTruckPayload computes accurate L300 utilization percentages', () => {
  const optA = calcTruckPayload('A');
  const optB = calcTruckPayload('B');
  assert.equal(optA.weightKg, 270);
  assert.equal(optA.utilizationPct, 23);
  assert.equal(optB.weightKg, 765);
  assert.equal(optB.utilizationPct, 64);
});

test('validateSerializedState sanitizes malformed input and preserves valid values', () => {
  assert.equal(validateSerializedState(null), null);
  const parsed = validateSerializedState({
    d0Layout: 'lurus',
    paintingId: 'mantingan',
    wallColors: { wallTop: '#123456', wallBot: 'bad-color' },
    overrides: {
      sofa: { name: 'Sofa Baru', scale: 99, color: '#abcdef', x: 1, y: 0.1, z: 0, rotY: 0.2, visible: true },
    },
    customObjects: [
      { id: 'c1', kind: 'kursi', name: 'Kursi Extra', x: 0, y: 0.1, z: 0, scale: 0.1, color: '#112233' },
      { invalid: true },
    ],
  });
  assert.ok(parsed);
  assert.equal(parsed.d0Layout, 'lurus');
  assert.equal(parsed.paintingId, 'mantingan');
  assert.equal(parsed.wallColors.wallTop, '#123456');
  assert.equal(parsed.wallColors.wallBot, '#5c6f5e');
  assert.equal(parsed.overrides.sofa.scale, 2.0);
  assert.equal(parsed.customObjects.length, 1);
  assert.equal(parsed.customObjects[0].scale, 0.4);
});

test('dramaturgy acts match the NAFS script requirements', () => {
  assert.equal(ACT_ORDER.length, 6);
  assert.equal(ACTOR_DEFS.length, 7);

  // Interlude must include both Ari and Tatik per page 1 of script
  assert.equal(ACTS.interlude.actors.ari.show, true);
  assert.equal(ACTS.interlude.actors.tatik.show, true);

  // Babak 2 flashback: Ari & Tatik absent, Yuni crouches, Riya early pregnancy
  assert.equal(ACTS.babak2.actors.ari.show, false);
  assert.equal(ACTS.babak2.actors.tatik.show, false);
  assert.equal(ACTS.babak2.actors.yuni.pose, 'crouch');
  assert.ok(ACTS.babak2.belly > 0 && ACTS.babak2.belly < 1);
  assert.ok(Boolean(ACTS.babak2.flashbackCue));

  // Babak 3 November: all 7 actors visible, Riya full pregnancy
  const b3Visible = Object.values(ACTS.babak3.actors).filter((a) => a.show).length;
  assert.equal(b3Visible, 7);
  assert.ok(ACTS.babak3.belly >= 1);

  // Ending: 3 bags visible, D0 open wide
  assert.equal(ACTS.ending.bagsOn, true);
  assert.ok(ACTS.ending.d0Open >= 0.9);
});
