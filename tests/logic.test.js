import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateDevice,
  armRocket,
  createInitialState,
  launchRocket,
  refuelRocket,
  toggleRoomExpansion,
} from '../src/logic.js';

test('la session commence sans pièce agrandie ni expérience', () => {
  const state = createInitialState();

  assert.deepEqual(state.expandedRooms, []);
  assert.equal(state.experiments, 0);
  assert.equal(state.rocket.fuel, 100);
  assert.equal(state.rocket.launched, false);
});

test("l'agrandissement d'une pièce est réversible et ne mute pas l'état initial", () => {
  const initial = createInitialState();
  const expanded = toggleRoomExpansion(initial, 'chemistry');

  assert.deepEqual(expanded.expandedRooms, ['chemistry']);
  assert.deepEqual(initial.expandedRooms, []);
  assert.deepEqual(toggleRoomExpansion(expanded, 'chemistry').expandedRooms, []);
});

test("une extension déjà active ne duplique pas la pièce", () => {
  const expanded = toggleRoomExpansion(createInitialState(), 'biology');

  assert.deepEqual(toggleRoomExpansion(expanded, 'engineering').expandedRooms, ['biology', 'engineering']);
});

test('activer un équipement le bascule et compte une nouvelle expérience', () => {
  const initial = createInitialState();
  const activated = activateDevice(initial, 'bioPrinter');
  const deactivated = activateDevice(activated, 'bioPrinter');

  assert.equal(activated.devices.bioPrinter, true);
  assert.equal(activated.experiments, 1);
  assert.equal(deactivated.devices.bioPrinter, false);
  assert.equal(deactivated.experiments, 1);
  assert.equal(initial.devices.bioPrinter, false);
});

test('un équipement inconnu ne change pas la session', () => {
  const initial = createInitialState();

  assert.equal(activateDevice(initial, 'inconnu'), initial);
});

test('la fusée doit être armée et avoir du carburant avant le lancement', () => {
  const initial = createInitialState();
  const blocked = launchRocket(initial);
  const armed = armRocket(initial);
  const launched = launchRocket(armed);

  assert.equal(blocked.rocket.launched, false);
  assert.equal(armed.rocket.armed, true);
  assert.equal(launched.rocket.launched, true);
  assert.equal(launched.rocket.armed, false);
  assert.equal(launchRocket(launched), launched);
});

test('le ravitaillement restaure le carburant de la fusée', () => {
  const empty = {
    ...createInitialState(),
    rocket: { ...createInitialState().rocket, fuel: 0 },
  };

  assert.equal(refuelRocket(empty).rocket.fuel, 100);
  assert.equal(refuelRocket(empty).rocket.launched, false);
});
