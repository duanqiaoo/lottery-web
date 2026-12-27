export type Position = [number, number];

export type AMapMap = {
  add: (overlays: unknown | unknown[]) => void;
  addControl: (control: unknown) => void;
  destroy: () => void;
  getBounds: () => { contains: (position: Position) => boolean };
  getCenter: () => { toArray: () => Position };
  getZoom: () => number;
  on: (eventName: string, callback: () => void) => void;
  off: (eventName: string, callback: () => void) => void;
  remove: (overlays: unknown | unknown[]) => void;
  setFeatures: (features: string[]) => void;
  setCenter: (center: Position, immediately?: boolean) => void;
  setPitch: (pitch: number, immediately?: boolean) => void;
  setRotation: (rotation: number, immediately?: boolean) => void;
  setZoom: (zoom: number, immediately?: boolean) => void;
};

export type LocaContainer = {
  animate: { start: () => void };
  viewControl: {
    addAnimates: (animations: Array<Record<string, unknown>>, callback?: () => void) => void;
    clearAnimates: () => void;
  };
};

type CameraView = {
  center: Position;
  zoom: number;
  pitch: number;
  rotation: number;
};

const NANJING_VIEW: Position = [118.796877, 32.060255];
export const DEFAULT_MAP_VIEW: CameraView = {
  center: NANJING_VIEW,
  zoom: 10.8,
  pitch: 0,
  rotation: 0,
};

const LANDMARKS = {
  zifeng: [118.7780466, 32.062678],
  gateOfTheOrient: [120.7208, 31.3235],
  xuzhouTvTower: [117.2858, 34.2058],
} satisfies Record<string, Position>;

function createCameraStep(
  previous: CameraView,
  next: CameraView,
  duration: number,
) {
  return {
    center: {
      value: next.center,
      control: [previous.center, next.center],
      timing: [0.3, 0, 0.1, 1],
      duration,
    },
    zoom: {
      value: next.zoom,
      control: [[0.3, previous.zoom], [1, next.zoom]],
      timing: [0.3, 0, 0.7, 1],
      duration,
    },
    pitch: {
      value: next.pitch,
      control: [[0.3, previous.pitch], [1, next.pitch]],
      timing: [0.3, 0, 1, 1],
      duration,
    },
    rotation: {
      value: next.rotation,
      control: [[0, previous.rotation], [1, next.rotation]],
      timing: [0, 0, 0.8, 1],
      duration,
    },
  };
}

function createOrbitStep(view: CameraView, duration: number) {
  return {
    zoom: {
      value: view.zoom,
      control: [[0.3, view.zoom], [1, view.zoom]],
      timing: [0.3, 0, 0.9, 1],
      duration,
    },
    pitch: {
      value: view.pitch,
      control: [[0.3, view.pitch], [1, view.pitch]],
      timing: [0.3, 0, 1, 1],
      duration,
    },
    rotation: {
      value: view.rotation + 360,
      control: [[0, view.rotation], [1, view.rotation + 360]],
      timing: [0, 0, 0.7, 1],
      duration,
    },
  };
}

export async function playLandmarkTour({
  map,
  loca,
}: {
  map: AMapMap;
  loca: LocaContainer;
}) {
  resetMapView(map);

  const zifengView: CameraView = {
    center: LANDMARKS.zifeng,
    zoom: 18,
    pitch: 60,
    rotation: -35,
  };
  const gateOfTheOrientView: CameraView = {
    center: LANDMARKS.gateOfTheOrient,
    zoom: 18,
    pitch: 60,
    rotation: -70,
  };
  const xuzhouTvTowerView: CameraView = {
    center: LANDMARKS.xuzhouTvTower,
    zoom: 18,
    pitch: 60,
    rotation: -125,
  };
  await new Promise<void>((resolve) => {
    loca.viewControl.addAnimates([
      createCameraStep(DEFAULT_MAP_VIEW, zifengView, 3500),
      createOrbitStep(zifengView, 5000),
      createCameraStep({ ...zifengView, rotation: zifengView.rotation + 360 }, gateOfTheOrientView, 6500),
      createOrbitStep(gateOfTheOrientView, 5000),
      createCameraStep({ ...gateOfTheOrientView, rotation: gateOfTheOrientView.rotation + 360 }, xuzhouTvTowerView, 7000),
      createOrbitStep(xuzhouTvTowerView, 5000),
      createCameraStep({ ...xuzhouTvTowerView, rotation: xuzhouTvTowerView.rotation + 360 }, DEFAULT_MAP_VIEW, 6500),
    ], resolve);
  });
}

export function resetMapView(map: AMapMap) {
  map.setZoom(DEFAULT_MAP_VIEW.zoom, true);
  map.setPitch(DEFAULT_MAP_VIEW.pitch, true);
  map.setCenter(DEFAULT_MAP_VIEW.center, true);
  map.setRotation(DEFAULT_MAP_VIEW.rotation, true);
}
