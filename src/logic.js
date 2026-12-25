const EXPERIMENT_DEVICES = new Set(['chemistry', 'engineering', 'bioPrinter', 'cl1']);

export function createInitialState() {
  return {
    expandedRooms: [],
    devices: {
      chemistry: false,
      engineering: false,
      datacenter: false,
      bioPrinter: false,
      cl1: false,
      rocketConsole: false,
    },
    experiments: 0,
    rocket: {
      fuel: 100,
      armed: false,
      launched: false,
    },
  };
}

export function toggleRoomExpansion(state, roomId) {
  const isExpanded = state.expandedRooms.includes(roomId);
  return {
    ...state,
    expandedRooms: isExpanded
      ? state.expandedRooms.filter((id) => id !== roomId)
      : [...state.expandedRooms, roomId],
  };
}

export function activateDevice(state, deviceId) {
  if (!Object.hasOwn(state.devices, deviceId)) {
    return state;
  }

  const nextValue = !state.devices[deviceId];
  return {
    ...state,
    devices: {
      ...state.devices,
      [deviceId]: nextValue,
    },
    experiments: state.experiments + (nextValue && EXPERIMENT_DEVICES.has(deviceId) ? 1 : 0),
  };
}

export function refuelRocket(state) {
  return {
    ...state,
    rocket: {
      ...state.rocket,
      fuel: 100,
    },
  };
}

export function armRocket(state) {
  if (state.rocket.launched) {
    return state;
  }

  return {
    ...state,
    rocket: {
      ...state.rocket,
      armed: !state.rocket.armed,
    },
  };
}

export function launchRocket(state) {
  if (state.rocket.launched || !state.rocket.armed || state.rocket.fuel <= 0) {
    return state;
  }

  return {
    ...state,
    rocket: {
      ...state.rocket,
      armed: false,
      launched: true,
    },
  };
}
