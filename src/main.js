import * as THREE from 'three';
import {
  activateDevice,
  armRocket,
  createInitialState,
  launchRocket,
  refuelRocket,
  toggleRoomExpansion,
} from './logic.js';
import { createWorld } from './world.js';

const gameElement = document.querySelector('#game');
const startScreen = document.querySelector('#start-screen');
const startButton = document.querySelector('#start-button');
const locationElement = document.querySelector('#location');
const coordsElement = document.querySelector('#coords');
const sessionStatusElement = document.querySelector('#session-status');
const sessionDetailElement = document.querySelector('#session-detail');
const promptElement = document.querySelector('#prompt');
const toastElement = document.querySelector('#toast');

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 120);
camera.rotation.order = 'YXZ';
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
gameElement.appendChild(renderer.domElement);

const world = createWorld(scene);
camera.position.copy(world.getSpawnPoint());

let state = createInitialState();
let started = false;
let yaw = 0;
let pitch = 0;
let currentInteraction = null;
let toastTimeout = null;
let audioContext = null;
let humGain = null;
const keys = new Set();
const clock = new THREE.Clock();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const movement = new THREE.Vector3();

function showToast(message) {
  toastElement.textContent = message;
  toastElement.classList.add('visible');
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => {
    toastElement.classList.remove('visible');
  }, 3200);
}

function syncWorld() {
  for (const [deviceId, active] of Object.entries(state.devices)) {
    world.setDeviceState(deviceId, active);
  }
  for (const room of world.rooms) {
    world.setRoomExpanded(room.id, state.expandedRooms.includes(room.id));
  }
  world.setRocketState(state.rocket);
  updateHud();
}

function updateHud() {
  const room = world.getRoomAt(camera.position);
  const outside = camera.position.z < -16;
  locationElement.textContent = room?.name || (outside ? 'Zone de lancement' : 'Corridor');
  coordsElement.textContent = `${camera.position.x.toFixed(1)}, ${camera.position.z.toFixed(1)}`;
  sessionStatusElement.textContent = state.rocket.launched
    ? 'Fusée en orbite'
    : state.rocket.armed
      ? 'Fusée armée'
      : 'Exploration libre';
  sessionDetailElement.textContent = `${state.experiments} expérience${state.experiments > 1 ? 's' : ''} · ${state.expandedRooms.length} extension${state.expandedRooms.length > 1 ? 's' : ''}`;
}

function interactionPrompt(interaction) {
  if (!interaction) {
    return '';
  }
  if (interaction.kind === 'device') {
    const status = state.devices[interaction.deviceId] ? 'actif' : 'inactif';
    return `[E] ${interaction.label} · ${status}`;
  }
  if (interaction.kind === 'rocket-console') {
    return `[E] ${interaction.label} · ${state.rocket.armed ? 'fusée armée' : 'fusée non armée'}`;
  }
  if (interaction.kind === 'rocket-launch') {
    if (state.rocket.launched) {
      return 'Fusée déjà lancée · explore la zone de lancement';
    }
    return state.rocket.armed
      ? '[E] Lancer la fusée'
      : '[E] Vérification du lanceur · armer depuis une console info';
  }
  if (interaction.kind === 'rocket-fuel') {
    return `[E] ${interaction.label} · réservoir ${state.rocket.fuel}%`;
  }
  return `[E] ${interaction.label}`;
}

function findInteraction() {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const interaction of world.interactables) {
    const distance = Math.hypot(
      camera.position.x - interaction.position.x,
      camera.position.z - interaction.position.z,
    );
    if (distance <= interaction.radius && distance < nearestDistance) {
      nearest = interaction;
      nearestDistance = distance;
    }
  }
  return nearest;
}

function interact() {
  if (!currentInteraction) {
    return;
  }
  const interaction = currentInteraction;
  if (interaction.kind === 'device') {
    state = activateDevice(state, interaction.deviceId);
    const active = state.devices[interaction.deviceId];
    showToast(`${interaction.label.split('—')[0].trim()} : ${active ? 'activé' : 'arrêté'}`);
  } else if (interaction.kind === 'rocket-console') {
    state = armRocket(state);
    showToast(state.rocket.armed ? 'Fusée armée · rejoins le lanceur extérieur' : 'Fusée désarmée');
  } else if (interaction.kind === 'rocket-launch') {
    if (state.rocket.launched) {
      showToast('La fusée est déjà en orbite.');
    } else if (!state.rocket.armed) {
      showToast('Arme d’abord la fusée depuis la console info de la salle silencieuse ou du datacenter.');
    } else if (state.rocket.fuel <= 0) {
      showToast('Le réservoir est vide. Fais le plein avant le lancement.');
    } else {
      state = launchRocket(state);
      showToast('Lancement confirmé · la mini-fusée quitte la station.');
    }
  } else if (interaction.kind === 'rocket-fuel') {
    state = refuelRocket(state);
    showToast('Réservoir rempli à 100 %.');
  } else if (interaction.kind === 'directory') {
    showToast('Chimie et ingénierie au fond · datacenter et biologie devant · salle silencieuse au centre · lanceur derrière l’entrepôt.');
  }
  syncWorld();
}

function expandCurrentRoom() {
  const room = world.getRoomAt(camera.position);
  if (!room) {
    showToast('Place-toi dans une salle pour agrandir son espace.');
    return;
  }
  state = toggleRoomExpansion(state, room.id);
  syncWorld();
  const expanded = state.expandedRooms.includes(room.id);
  showToast(`${room.name} : ${expanded ? 'pièce agrandie' : 'taille initiale restaurée'}.`);
}

function isColliding(x, z) {
  const radius = 0.35;
  return world.colliders.some((collider) => (
    collider.active
    && x + radius > collider.minX
    && x - radius < collider.maxX
    && z + radius > collider.minZ
    && z - radius < collider.maxZ
  ));
}

function movePlayer(delta) {
  const forwardInput = Number(keys.has('KeyW') || keys.has('KeyZ') || keys.has('ArrowUp'))
    - Number(keys.has('KeyS') || keys.has('ArrowDown'));
  const rightInput = Number(keys.has('KeyD') || keys.has('ArrowRight'))
    - Number(keys.has('KeyA') || keys.has('KeyQ') || keys.has('ArrowLeft'));
  if (forwardInput === 0 && rightInput === 0) {
    return;
  }
  forward.set(-Math.sin(yaw), 0, -Math.cos(yaw));
  right.set(Math.cos(yaw), 0, -Math.sin(yaw));
  movement.copy(forward).multiplyScalar(forwardInput).addScaledVector(right, rightInput).normalize();
  const speed = keys.has('ShiftLeft') || keys.has('ShiftRight') ? 7 : 4.5;
  const distance = speed * delta;
  const nextX = THREE.MathUtils.clamp(camera.position.x + movement.x * distance, -35, 35);
  const nextZ = THREE.MathUtils.clamp(camera.position.z + movement.z * distance, -40, 20);
  if (!isColliding(nextX, camera.position.z)) {
    camera.position.x = nextX;
  }
  if (!isColliding(camera.position.x, nextZ)) {
    camera.position.z = nextZ;
  }
}

function initAudio() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      return;
    }
    audioContext = new AudioContext();
    const oscillator = audioContext.createOscillator();
    humGain = audioContext.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.value = 58;
    humGain.gain.value = 0;
    oscillator.connect(humGain);
    humGain.connect(audioContext.destination);
    oscillator.start();
    audioContext.resume();
  } catch {
    audioContext = null;
    humGain = null;
  }
}

function updateAudio() {
  if (!audioContext || !humGain) {
    return;
  }
  const target = world.getNoiseLevel(camera.position);
  humGain.gain.setTargetAtTime(target, audioContext.currentTime, 0.12);
}

function requestMouseControl() {
  if (started && renderer.domElement.requestPointerLock) {
    const request = renderer.domElement.requestPointerLock();
    if (request?.catch) {
      request.catch(() => {});
    }
  }
}

startButton.addEventListener('click', () => {
  started = true;
  startScreen.classList.add('hidden');
  requestMouseControl();
  initAudio();
  showToast('Bienvenue · explore librement, utilise E et agrandis une pièce avec R.');
});

renderer.domElement.addEventListener('click', requestMouseControl);

document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement !== renderer.domElement) {
    keys.clear();
  }
});

document.addEventListener('mousemove', (event) => {
  if (document.pointerLockElement !== renderer.domElement) {
    return;
  }
  yaw -= event.movementX * 0.002;
  pitch = THREE.MathUtils.clamp(pitch - event.movementY * 0.002, -1.35, 1.35);
});

document.addEventListener('keydown', (event) => {
  if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
    keys.add(event.code);
    event.preventDefault();
  }
  if (event.repeat) {
    return;
  }
  if (event.code === 'KeyE' && started) {
    interact();
  }
  if (event.code === 'KeyR' && started) {
    expandCurrentRoom();
  }
});

document.addEventListener('keyup', (event) => {
  keys.delete(event.code);
});

window.addEventListener('blur', () => keys.clear());
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function animate() {
  requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 0.05);
  const time = clock.elapsedTime;
  if (started) {
    movePlayer(delta);
  }
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;
  currentInteraction = findInteraction();
  promptElement.textContent = interactionPrompt(currentInteraction);
  promptElement.classList.toggle('visible', Boolean(currentInteraction));
  world.update(time, delta);
  updateHud();
  updateAudio();
  renderer.render(scene, camera);
}

syncWorld();
animate();
