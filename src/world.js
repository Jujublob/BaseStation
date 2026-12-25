import * as THREE from 'three';

const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 12);
const sphereGeometry = new THREE.SphereGeometry(1, 12, 8);
const materialCache = new Map();

export const ROOM_DEFINITIONS = [
  { id: 'chemistry', name: 'Chimie', x: -13, z: -9, width: 16, depth: 12, color: 0x2dd4bf, floor: 0x183f43, openSide: 'south' },
  { id: 'engineering', name: 'Ingénierie', x: 13, z: -9, width: 16, depth: 12, color: 0xf59e0b, floor: 0x403522, openSide: 'south' },
  { id: 'datacenter', name: 'Mini-datacenter', x: -14, z: 9, width: 14, depth: 12, color: 0x818cf8, floor: 0x242b4b, openSide: 'north' },
  { id: 'quiet', name: 'Salle silencieuse', x: 0, z: 11, width: 12, depth: 8, color: 0x94a3b8, floor: 0x293844, openSide: 'north' },
  { id: 'biology', name: 'Biologie', x: 14, z: 9, width: 14, depth: 12, color: 0xf472b6, floor: 0x412b3d, openSide: 'north' },
  { id: 'hall', name: 'Hall central', x: 0, z: 0, width: 12, depth: 10, color: 0x38bdf8, floor: 0x203b4b, openSide: 'none' },
];

function getMaterial(color, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}-${emissive}-${emissiveIntensity}`;
  if (!materialCache.has(key)) {
    materialCache.set(key, new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity,
      roughness: 0.72,
      metalness: 0.16,
    }));
  }
  return materialCache.get(key);
}

function box(parent, color, x, y, z, width, height, depth, material = null) {
  const mesh = new THREE.Mesh(boxGeometry, material || getMaterial(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(width, height, depth);
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, color, x, y, z, radius, height, material = null) {
  const mesh = new THREE.Mesh(cylinderGeometry, material || getMaterial(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(radius, height, radius);
  parent.add(mesh);
  return mesh;
}

function sphere(parent, color, x, y, z, radius, material = null) {
  const mesh = new THREE.Mesh(sphereGeometry, material || getMaterial(color));
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(radius);
  parent.add(mesh);
  return mesh;
}

function makeLabel(parent, text, x, y, z, color = '#5eead4', width = 5) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  context.fillStyle = 'rgba(5, 18, 29, 0.88)';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = color;
  context.lineWidth = 5;
  context.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);
  context.fillStyle = color;
  context.font = 'bold 40px sans-serif';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(text.toUpperCase(), canvas.width / 2, canvas.height / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
  }));
  sprite.position.set(x, y, z);
  sprite.scale.set(width, width / 4, 1);
  parent.add(sprite);
  return sprite;
}

function addCollider(colliders, x, z, width, depth, roomId = null) {
  const collider = {
    minX: x - width / 2,
    maxX: x + width / 2,
    minZ: z - depth / 2,
    maxZ: z + depth / 2,
    active: true,
    roomId,
  };
  colliders.push(collider);
  return collider;
}

function addInteractable(interactables, data) {
  interactables.push({
    radius: 2.5,
    ...data,
    position: new THREE.Vector3(data.x, data.y ?? 1, data.z),
  });
}

export function createWorld(scene) {
  const root = new THREE.Group();
  const colliders = [];
  const interactables = [];
  const rooms = [];
  const deviceLights = new Map();
  const deviceStates = {};
  const animated = [];
  const blinkingLights = [];
  scene.add(root);
  scene.background = new THREE.Color(0x08111d);
  scene.fog = new THREE.Fog(0x08111d, 32, 82);

  const hemisphere = new THREE.HemisphereLight(0xc4e7ff, 0x14212c, 1.5);
  scene.add(hemisphere);
  const sunlight = new THREE.DirectionalLight(0xffffff, 2.1);
  sunlight.position.set(12, 24, 10);
  scene.add(sunlight);

  box(root, 0x102630, 0, -0.35, 0, 80, 0.5, 80);
  box(root, 0x263c47, 0, -0.08, 0, 44, 0.18, 32);
  const grid = new THREE.GridHelper(44, 44, 0x3b6472, 0x1d3542);
  grid.position.y = 0.035;
  grid.scale.z = 32 / 44;
  root.add(grid);

  box(root, 0x1b303d, -22, 2, 0, 0.35, 4, 32);
  addCollider(colliders, -22, 0, 0.35, 32);
  box(root, 0x1b303d, 22, 2, 0, 0.35, 4, 32);
  addCollider(colliders, 22, 0, 0.35, 32);
  box(root, 0x1b303d, 0, 2, 16, 44, 4, 0.35);
  addCollider(colliders, 0, 16, 44, 0.35);
  box(root, 0x1b303d, -12.5, 2, -16, 19, 4, 0.35);
  addCollider(colliders, -12.5, -16, 19, 0.35);
  box(root, 0x1b303d, 12.5, 2, -16, 19, 4, 0.35);
  addCollider(colliders, 12.5, -16, 19, 0.35);

  for (let z = -14; z <= 14; z += 4) {
    box(root, 0x314b59, 0, 4, z, 44, 0.18, 0.18);
  }
  for (let x = -20; x <= 20; x += 5) {
    box(root, 0x314b59, x, 4, 0, 0.18, 0.18, 32);
  }

  const layoutRoom = (room) => {
    const depth = room.baseDepth + (room.expanded ? 3 : 0);
    const openZ = room.backZ + room.direction * depth;
    const centerZ = (room.backZ + openZ) / 2;
    room.depth = depth;
    room.openZ = openZ;
    room.centerZ = centerZ;
    room.center.z = centerZ;
    room.floor.position.z = centerZ;
    room.floor.scale.z = depth;
    for (const wall of room.sideWalls) {
      wall.mesh.position.z = centerZ;
      wall.mesh.scale.z = depth;
      wall.collider.minZ = Math.min(room.backZ, openZ);
      wall.collider.maxZ = Math.max(room.backZ, openZ);
    }
    if (room.openBeam) {
      room.openBeam.position.z = openZ;
    }
    if (room.label) {
      room.label.position.z = openZ + room.direction * 0.35;
    }
  };

  const createRoom = (definition) => {
    const group = new THREE.Group();
    root.add(group);
    const direction = definition.openSide === 'north' ? -1 : 1;
    const backZ = definition.openSide === 'north'
      ? definition.z + definition.depth / 2
      : definition.z - definition.depth / 2;
    const room = {
      ...definition,
      group,
      floor: box(group, definition.floor, definition.x, -0.01, definition.z, definition.width, 0.16, definition.depth),
      sideWalls: [],
      colliders: [],
      baseDepth: definition.depth,
      expanded: false,
      direction,
      backZ,
      center: new THREE.Vector3(definition.x, 0, definition.z),
    };
    const wallColor = new THREE.Color(definition.color).multiplyScalar(0.35).getHex();

    if (definition.id === 'hall') {
      for (const x of [-5.5, 5.5]) {
        for (const z of [-4.5, 4.5]) {
          box(group, 0x41616e, x, 1.8, z, 0.35, 3.6, 0.35);
        }
      }
    } else {
      box(group, wallColor, definition.x, 1.5, backZ, definition.width, 3, 0.25);
      room.colliders.push(addCollider(colliders, definition.x, backZ, definition.width, 0.25, definition.id));
      for (const side of [-1, 1]) {
        const x = definition.x + side * definition.width / 2;
        const mesh = box(group, wallColor, x, 1.5, definition.z, 0.25, 3, definition.depth);
        const collider = addCollider(colliders, x, definition.z, 0.25, definition.depth, definition.id);
        room.sideWalls.push({ mesh, collider });
        room.colliders.push(collider);
      }
    }

    room.openBeam = box(group, definition.color, definition.x, 3.1, definition.z + direction * definition.depth / 2, definition.width, 0.16, 0.22);
    room.label = makeLabel(group, definition.name, definition.x, 3.75, definition.z + direction * definition.depth / 2, `#${definition.color.toString(16).padStart(6, '0')}`, 5.5);
    layoutRoom(room);
    rooms.push(room);
    return room;
  };

  ROOM_DEFINITIONS.forEach(createRoom);

  const registerDeviceLight = (deviceId, material) => {
    if (!deviceLights.has(deviceId)) {
      deviceLights.set(deviceId, []);
    }
    deviceLights.get(deviceId).push(material);
  };

  const addTable = (x, z, width = 3, depth = 1.2, color = 0x47606b) => {
    box(root, color, x, 0.78, z, width, 0.16, depth);
    for (const dx of [-width / 2 + 0.2, width / 2 - 0.2]) {
      for (const dz of [-depth / 2 + 0.15, depth / 2 - 0.15]) {
        box(root, 0x263b47, x + dx, 0.38, z + dz, 0.12, 0.75, 0.12);
      }
    }
    addCollider(colliders, x, z, width, depth);
  };

  const addConsole = (x, z, kind, label, deviceId, color = 0x5eead4) => {
    addTable(x, z, 2.5, 1.1, 0x334b5a);
    const screenMaterial = new THREE.MeshStandardMaterial({
      color: 0x102a38,
      emissive: color,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    });
    box(root, 0x172c38, x, 1.35, z - 0.25, 1.55, 0.72, 0.12, screenMaterial);
    const lightMaterial = new THREE.MeshStandardMaterial({
      color: 0x18313d,
      emissive: color,
      emissiveIntensity: 0.25,
    });
    box(root, 0x18313d, x + 0.85, 1.02, z + 0.25, 0.16, 0.08, 0.16, lightMaterial);
    registerDeviceLight(deviceId, screenMaterial);
    registerDeviceLight(deviceId, lightMaterial);
    addInteractable(interactables, { x, y: 1, z: z + 1.25, kind, deviceId, label });
  };

  const addServerRack = (x, z) => {
    box(root, 0x202c40, x, 1.25, z, 1.25, 2.5, 1.1);
    addCollider(colliders, x, z, 1.25, 1.1);
    for (let row = 0; row < 5; row += 1) {
      const material = new THREE.MeshStandardMaterial({
        color: 0x182b3b,
        emissive: row % 2 ? 0x818cf8 : 0x5eead4,
        emissiveIntensity: 0.7,
      });
      box(root, 0x182b3b, x - 0.35 + (row % 2) * 0.7, 0.55 + row * 0.36, z + 0.57, 0.16, 0.08, 0.05, material);
      registerDeviceLight('datacenter', material);
      blinkingLights.push({ material, phase: row + x });
    }
  };

  const addFan = (x, y, z) => {
    const blades = new THREE.Group();
    blades.position.set(x, y, z);
    root.add(blades);
    for (let index = 0; index < 3; index += 1) {
      const blade = box(blades, 0x7891a1, 0, 0, 0, 0.18, 1.1, 0.08);
      blade.rotation.z = index * Math.PI * 2 / 3;
      blade.position.set(Math.sin(index * Math.PI * 2 / 3) * 0.45, Math.cos(index * Math.PI * 2 / 3) * 0.45, 0);
    }
    animated.push({ type: 'fan', object: blades });
  };

  const addChemistry = () => {
    addTable(-13, -10, 5.5, 1.5, 0x35515a);
    const bottleColors = [0x5eead4, 0xf59e0b, 0xf472b6, 0x818cf8, 0xa7f3d0];
    bottleColors.forEach((color, index) => {
      cylinder(root, color, -15 + index, 1.18, -10, 0.16, 0.55 + index * 0.06);
      cylinder(root, 0xd7e4ea, -15 + index, 1.52 + index * 0.03, -10, 0.09, 0.12);
    });
    const flaskMaterial = new THREE.MeshStandardMaterial({
      color: 0x5eead4,
      emissive: 0x2dd4bf,
      emissiveIntensity: 0.8,
      transparent: true,
      opacity: 0.75,
    });
    sphere(root, 0x5eead4, -11.5, 1.25, -10, 0.35, flaskMaterial);
    cylinder(root, 0xd7e4ea, -11.5, 1.65, -10, 0.1, 0.55);
    addConsole(-13, -7.7, 'device', 'Poste de chimie — lancer une expérience', 'chemistry', 0x2dd4bf);
    box(root, 0x29434e, -18.5, 1.5, -12.5, 2.5, 3, 1.4);
    addCollider(colliders, -18.5, -12.5, 2.5, 1.4);
    makeLabel(root, 'Réactions', -13, 2.6, -14.6, '#5eead4', 3.5);
  };

  const addEngineering = () => {
    addTable(13, -10, 5.5, 1.5, 0x5b4b32);
    box(root, 0x354854, 17, 1.25, -12, 2.4, 2.5, 1.8);
    addCollider(colliders, 17, -12, 2.4, 1.8);
    cylinder(root, 0xf59e0b, 17, 2.8, -12, 0.35, 0.5);
    const arm = box(root, 0xf59e0b, 17, 3.35, -12, 0.25, 1.5, 0.25);
    arm.rotation.z = -0.45;
    box(root, 0x354854, 9, 1.5, -13.5, 2.8, 2.5, 0.5);
    addCollider(colliders, 9, -13.5, 2.8, 0.5);
    addConsole(13, -7.7, 'device', 'Atelier ingénierie — activer le banc de test', 'engineering', 0xf59e0b);
    makeLabel(root, 'Ingénierie', 13, 2.6, -14.6, '#f59e0b', 3.5);
  };

  const addDatacenter = () => {
    for (const x of [-18, -10]) {
      for (const z of [7, 10, 13]) {
        addServerRack(x, z);
      }
    }
    addFan(-14, 2.7, 14.4);
    addConsole(-17, 5, 'device', 'Mini-datacenter — basculer les serveurs', 'datacenter', 0x818cf8);
    addConsole(-11, 5, 'rocket-console', 'Contrôle info — guidage de la fusée', 'rocketConsole', 0xf59e0b);
    makeLabel(root, 'Calcul & info', -14, 2.8, 14.6, '#a5b4fc', 4);
  };

  const addQuietRoom = () => {
    for (const x of [-4, -2, 0, 2, 4]) {
      box(root, 0x536471, x, 1.7, 14.75, 1.4, 2.2, 0.18);
    }
    addTable(0, 13, 3.5, 1, 0x40515c);
    addConsole(0, 10.5, 'rocket-console', 'Salle silencieuse — console de guidage', 'rocketConsole', 0xf59e0b);
    makeLabel(root, 'Silence / info', 0, 2.8, 14.5, '#cbd5e1', 4);
  };

  const addBiology = () => {
    addTable(14, 7.5, 5, 1.4, 0x5b3c52);
    const printer = new THREE.Group();
    printer.position.set(11, 0, 11);
    root.add(printer);
    box(printer, 0x51374d, 0, 1.25, 0, 2.2, 2.5, 1.8);
    box(printer, 0x1d2c38, 0, 1.4, 0.93, 1.5, 1.1, 0.08);
    const printHead = box(printer, 0xf472b6, 0, 1.65, 1.02, 0.55, 0.18, 0.18);
    sphere(printer, 0xf9a8d4, 0, 0.65, 1.05, 0.28);
    addCollider(colliders, 11, 11, 2.2, 1.8);
    registerDeviceLight('bioPrinter', printHead.material);
    animated.push({ type: 'printer', object: printHead, baseY: 1.65 });
    addInteractable(interactables, { x: 11, y: 1, z: 12.5, kind: 'device', deviceId: 'bioPrinter', label: 'Imprimante 3D de tissues vivants — lancer une impression' });

    cylinder(root, 0x6b4c68, 17, 1.5, 11, 1.25, 3);
    const scannerMaterial = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xf472b6,
      emissiveIntensity: 0.45,
    });
    const scanner = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.12, 8, 24), scannerMaterial);
    scanner.position.set(17, 1.8, 11);
    scanner.rotation.x = Math.PI / 2;
    root.add(scanner);
    addCollider(colliders, 17, 11, 2.5, 2.5);
    registerDeviceLight('cl1', scannerMaterial);
    addInteractable(interactables, { x: 17, y: 1, z: 12.7, kind: 'device', deviceId: 'cl1', label: 'CL1 — activer le scanner biologique' });

    for (const x of [9, 12, 15]) {
      cylinder(root, 0x35515a, x, 0.8, 14, 0.45, 1.6);
      sphere(root, x === 12 ? 0xf472b6 : 0x5eead4, x, 1.25, 14, 0.25);
    }
    makeLabel(root, 'Biologie', 14, 2.8, 14.6, '#f9a8d4', 3.5);
  };

  const addHall = () => {
    cylinder(root, 0x274555, 0, 0.25, 0, 1.4, 0.5);
    const hologramMaterial = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.2,
      transparent: true,
      opacity: 0.65,
    });
    sphere(root, 0x38bdf8, 0, 1.7, 0, 0.65, hologramMaterial);
    addInteractable(interactables, { x: 0, y: 1, z: 1.8, kind: 'directory', label: 'Annuaire de la station — repérer les salles' });
    makeLabel(root, 'BaseStation', 0, 3.7, -4.8, '#7dd3fc', 6);
    makeLabel(root, 'Chimie ←  → Ingénierie', 0, 2.8, -3.5, '#a7f3d0', 5);
    makeLabel(root, 'Datacenter ←  → Biologie', 0, 2.8, 3.5, '#c4b5fd', 5);
  };

  let rocketCollider = null;
  const addRocket = () => {
    box(root, 0x1b3038, 0, -0.02, -22, 6, 0.16, 12);
    cylinder(root, 0x354b55, 0, 0.08, -27, 5, 0.3);
    cylinder(root, 0x172a34, 0, 0.25, -27, 3.8, 0.12);
    for (const x of [-4, 4]) {
      box(root, 0xf59e0b, x, 0.28, -27, 0.25, 0.08, 5);
    }
    const rocket = new THREE.Group();
    rocket.position.set(0, 0, -27);
    root.add(rocket);
    cylinder(rocket, 0xd7e4ea, 0, 2.5, 0, 0.65, 4);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.4, 12), getMaterial(0xf59e0b));
    nose.position.y = 5.2;
    rocket.add(nose);
    for (const side of [-1, 1]) {
      const fin = box(rocket, 0xf59e0b, side * 0.75, 1.1, 0, 0.7, 1.2, 0.18);
      fin.rotation.z = side * 0.25;
    }
    cylinder(rocket, 0x354b55, 0, 0.35, 0, 0.42, 0.5);
    const flameMaterial = new THREE.MeshBasicMaterial({ color: 0xffa94d, transparent: true, opacity: 0.85 });
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.2, 12), flameMaterial);
    flame.position.y = -0.8;
    flame.rotation.x = Math.PI;
    flame.visible = false;
    rocket.add(flame);
    rocketCollider = addCollider(colliders, 0, -27, 1.5, 1.5);
    addInteractable(interactables, { x: 0, y: 1, z: -22, kind: 'rocket-launch', label: 'Lanceur — lancer la fusée si elle est armée' });
    cylinder(root, 0x49616b, 4, 1.1, -22, 0.65, 2.2);
    box(root, 0xf59e0b, 4, 1.4, -21.3, 0.5, 0.35, 0.1);
    addInteractable(interactables, { x: 4, y: 1, z: -20.8, kind: 'rocket-fuel', label: 'Ravitaillement — remplir le réservoir' });
    makeLabel(root, 'Lanceur amateur', 0, 3.2, -32, '#fcd34d', 5);
  };

  addChemistry();
  addEngineering();
  addDatacenter();
  addQuietRoom();
  addBiology();
  addHall();
  addRocket();

  const getRoomAt = (position) => {
    const matches = rooms.filter((room) => (
      Math.abs(position.x - room.x) <= room.width / 2
      && position.z >= Math.min(room.backZ, room.openZ)
      && position.z <= Math.max(room.backZ, room.openZ)
    ));
    matches.sort((a, b) => a.width * a.depth - b.width * b.depth);
    return matches[0] || null;
  };

  const setRoomExpanded = (roomId, expanded) => {
    const room = rooms.find((item) => item.id === roomId);
    if (!room) {
      return;
    }
    room.expanded = expanded;
    layoutRoom(room);
  };

  const setDeviceState = (deviceId, active) => {
    deviceStates[deviceId] = active;
    for (const material of deviceLights.get(deviceId) || []) {
      material.emissiveIntensity = active ? 1.8 : 0.25;
    }
  };

  let elapsed = 0;
  let launchStarted = 0;
  let previousRocketState = { launched: false };
  const rocket = root.children.find((child) => child.isGroup && child.position.z === -27);
  const flame = rocket?.children.find((child) => child.isMesh && child.material?.isMeshBasicMaterial);

  const setRocketState = (state) => {
    if (state.launched && !previousRocketState.launched) {
      launchStarted = elapsed;
    }
    previousRocketState = { ...state };
    if (rocketCollider) {
      rocketCollider.active = !state.launched;
    }
    if (!state.launched && rocket) {
      rocket.position.y = 0;
      rocket.visible = true;
      if (flame) {
        flame.visible = false;
      }
    }
  };

  const update = (time, delta = 0.016) => {
    elapsed = time;
    for (const item of animated) {
      if (item.type === 'fan') {
        item.object.rotation.z += delta * (deviceStates.datacenter ? 5 : 0.35);
      }
      if (item.type === 'printer' && deviceStates.bioPrinter) {
        item.object.position.y = item.baseY + Math.sin(time * 4) * 0.25;
      }
    }
    for (const item of blinkingLights) {
      item.material.emissiveIntensity = deviceStates.datacenter
        ? 0.65 + Math.sin(time * 4 + item.phase) * 0.45
        : 0.18;
    }
    if (rocket && previousRocketState.launched) {
      const progress = Math.min(Math.max((time - launchStarted) / 5, 0), 1);
      rocket.position.y = progress * progress * 24;
      if (flame) {
        flame.visible = progress < 0.7;
        flame.scale.y = 0.8 + Math.sin(time * 18) * 0.2;
      }
    }
  };

  const getNoiseLevel = (position) => {
    const room = getRoomAt(position);
    if (room?.id === 'quiet') {
      return 0.01;
    }
    if (room?.id === 'datacenter') {
      return 0.14;
    }
    return 0.025;
  };

  return {
    colliders,
    interactables,
    rooms,
    getRoomAt,
    getNoiseLevel,
    getSpawnPoint: () => new THREE.Vector3(0, 1.7, 4),
    setRoomExpanded,
    setDeviceState,
    setRocketState,
    update,
  };
}
