import { load } from '@amap/amap-jsapi-loader';
import { Alert, Button, Spin, Switch } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { LuClapperboard, LuColumns2, LuLayers3, LuMapPinned, LuSettings, LuSlidersHorizontal } from 'react-icons/lu';
import { DEFAULT_MAP_VIEW, playLandmarkTour, resetMapView, type AMapMap, type LocaContainer } from './cameraTour';
import { getAudienceProfile } from './audienceProfiles';
import { LeftDashboardPanels } from './LeftDashboardPanels';
import { lotteryOutlets, type LotteryOutlet } from './lotteryOutlets';
import { getRankingScopeFromMap, type RankingScope } from './regionalRanking';
import { RightInsightPanel } from './RightInsightPanel';

type MapStatus = 'loading' | 'ready' | 'missing-key' | 'error';

type AMapWithControls = {
  Circle: new (options: Record<string, unknown>) => unknown;
  InfoWindow: new (options?: Record<string, unknown>) => AMapInfoWindow;
  Map: new (container: HTMLElement, options: Record<string, unknown>) => AMapMap;
  Marker: new (options: Record<string, unknown>) => AMapMarker;
  Pixel: new (x: number, y: number) => unknown;
  Scale: new (options?: Record<string, unknown>) => unknown;
  ToolBar: new (options?: Record<string, unknown>) => unknown;
};

type AMapMarker = {
  hide: () => void;
  on: (eventName: string, callback: () => void) => void;
  setContent: (content: string) => void;
  setOffset: (offset: unknown) => void;
  setPosition: (position: LotteryOutlet['location']) => void;
  show: () => void;
};

type AMapInfoWindow = {
  close: () => void;
  open: (map: AMapMap, position: LotteryOutlet['location']) => void;
  setContent: (content: string) => void;
};

type LocaApi = {
  Container: new (options: { map: AMapMap }) => LocaContainer;
};

type LayerVisibility = {
  other: boolean;
  sports: boolean;
  welfare: boolean;
};

type RecommendationVisibility = {
  compliance: boolean;
  sports: boolean;
  welfare: boolean;
};

type OutletLayerController = {
  destroy: () => void;
  setVisible: (type: LotteryOutlet['type'], visible: boolean) => void;
};

const BASE_MAP_FEATURES = ['bg', 'road', 'building'];
const MAP_FEATURES_WITH_POI = [...BASE_MAP_FEATURES, 'point'];
const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  welfare: true,
  sports: true,
  other: false,
};
const DEFAULT_RECOMMENDATION_VISIBILITY: RecommendationVisibility = {
  welfare: false,
  sports: false,
  compliance: false,
};

let amapApiPromise: Promise<AMapWithControls> | undefined;
let locaApiPromise: Promise<LocaApi> | undefined;

function loadAmapApi(key: string) {
  if (amapApiPromise) return amapApiPromise;

  const promise = load({
    key,
    version: '2.0',
    plugins: ['AMap.Scale', 'AMap.ToolBar'],
  }).then((AMap) => AMap as AMapWithControls);

  amapApiPromise = promise;
  void promise.catch(() => {
    if (amapApiPromise === promise) amapApiPromise = undefined;
  });

  return promise;
}

function loadLocaApi(key: string) {
  if (window.Loca) return Promise.resolve(window.Loca as LocaApi);
  if (locaApiPromise) return locaApiPromise;

  locaApiPromise = new Promise<LocaApi>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/loca?v=2.0.0&key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => {
      if (window.Loca) {
        resolve(window.Loca as LocaApi);
      } else {
        reject(new Error('Loca 动画脚本加载完成，但未找到 Loca API。'));
      }
    };
    script.onerror = () => reject(new Error(`Loca 动画脚本加载失败：${script.src}`));
    document.head.appendChild(script);
  });

  void locaApiPromise.catch(() => {
    locaApiPromise = undefined;
  });

  return locaApiPromise;
}

function getLoadErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string' && error) return error;
  if (error instanceof Event) {
    const target = error.target;

    if (target instanceof HTMLScriptElement) {
      return `高德基础地图脚本加载失败，请检查 Key、域名白名单和网络连接。`;
    }

    return '高德基础地图脚本加载失败，请检查 Key、域名白名单和网络连接。';
  }

  try {
    return JSON.stringify(error) || '高德地图加载失败，请稍后重试。';
  } catch {
    return '高德地图加载失败，请稍后重试。';
  }
}

type MarkerAppearance = {
  iconSize: number;
  size: number;
};

type OutletMarkerItem = {
  count?: number;
  id: string;
  location: LotteryOutlet['location'];
  outlet?: LotteryOutlet;
  type: LotteryOutlet['type'];
};

const INDIVIDUAL_MARKER_MIN_ZOOM = 14;
const MAX_RENDERED_MARKERS = 700;

function getMarkerAppearance(zoom: number): MarkerAppearance {
  if (zoom <= 12) return { size: 16, iconSize: 10 };
  if (zoom <= 14) return { size: 19, iconSize: 12 };
  return { size: 22, iconSize: 14 };
}

function createOutletMarkerContent(outlet: LotteryOutlet, appearance: MarkerAppearance) {
  const icon = outlet.type === 'welfare' ? '/images/square/fucai.png' : '/images/square/ticai.png';
  const palette = outlet.type === 'welfare'
    ? { background: '#fff1f2', border: '#fda4af' }
    : { background: '#eff6ff', border: '#93c5fd' };

  return `<span aria-label="${outlet.name}" style="display:flex;width:${appearance.size}px;height:${appearance.size}px;align-items:center;justify-content:center;border:1px solid ${palette.border};border-radius:9999px;background:${palette.background};box-shadow:0 1px 3px rgb(15 23 42 / 0.14);">
    <img src="${icon}" alt="" width="${appearance.iconSize}" height="${appearance.iconSize}" style="display:block;object-fit:contain;" />
  </span>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>'"]/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[character] ?? character);
}

function createOutletHoverContent(outlet: LotteryOutlet) {
  const rows = outlet.type === 'welfare'
    ? [['编号', outlet.id], ['名称', outlet.name], ['地址', outlet.address]]
    : [['名称', outlet.name], ['地址', outlet.address]];
  const rowMarkup = rows.map(([label, value]) => `<div style="display:grid;grid-template-columns:34px minmax(0,1fr);gap:8px;align-items:start;line-height:18px;">
    <span style="color:#94a3b8;">${label}</span>
    <span style="color:#f8fafc;word-break:break-all;">${escapeHtml(value)}</span>
  </div>`).join('');

  return `<div role="tooltip" style="min-width:210px;max-width:280px;border:1px solid rgba(71,85,105,.65);border-radius:8px;background:rgba(30,41,59,.96);padding:9px 11px;box-shadow:0 10px 24px rgba(15,23,42,.28);font-size:12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif;">${rowMarkup}</div>`;
}

function createOutletClusterContent(item: OutletMarkerItem) {
  const palette = item.type === 'welfare'
    ? { background: '#fff1f2', border: '#fb7185', text: '#be123c' }
    : { background: '#eff6ff', border: '#60a5fa', text: '#1d4ed8' };
  const size = item.count && item.count >= 100 ? 34 : item.count && item.count >= 10 ? 30 : 26;

  return `<span aria-label="${item.type === 'welfare' ? '福彩' : '体彩'}网点聚合 ${item.count ?? 0} 家" style="display:flex;width:${size}px;height:${size}px;align-items:center;justify-content:center;border:1px solid ${palette.border};border-radius:9999px;background:${palette.background};box-shadow:0 1px 4px rgb(15 23 42 / 0.16);color:${palette.text};font-size:11px;font-weight:700;line-height:1;">${item.count ?? 0}</span>`;
}

function getOutletMarkerSize(item: OutletMarkerItem, appearance: MarkerAppearance) {
  if (item.outlet) return appearance.size;
  return item.count && item.count >= 100 ? 34 : item.count && item.count >= 10 ? 30 : 26;
}

function getClusterGridSize(zoom: number) {
  if (zoom < 9) return 0.5;
  if (zoom < 11) return 0.12;
  if (zoom < 12.5) return 0.045;
  return 0.016;
}

function getVisibleOutletMarkerItems(
  outlets: LotteryOutlet[],
  bounds: ReturnType<AMapMap['getBounds']>,
  zoom: number,
): OutletMarkerItem[] {
  const visibleOutlets = outlets.filter((outlet) => bounds.contains(outlet.location));
  if (zoom >= INDIVIDUAL_MARKER_MIN_ZOOM && visibleOutlets.length <= MAX_RENDERED_MARKERS) {
    return visibleOutlets.map((outlet) => ({ id: outlet.id, location: outlet.location, outlet, type: outlet.type }));
  }

  const buildClusters = (gridSize: number) => {
    const clusters = new Map<string, { count: number; latitude: number; longitude: number; type: LotteryOutlet['type'] }>();

    visibleOutlets.forEach((outlet) => {
      const [longitude, latitude] = outlet.location;
      const cellX = Math.floor(longitude / gridSize);
      const cellY = Math.floor(latitude / gridSize);
      const id = `cluster:${outlet.type}:${cellX}:${cellY}`;
      const current = clusters.get(id);

      if (current) {
        current.count += 1;
        current.longitude += longitude;
        current.latitude += latitude;
        return;
      }

      clusters.set(id, { count: 1, longitude, latitude, type: outlet.type });
    });

    return [...clusters.entries()].map(([id, cluster]) => ({
      id,
      count: cluster.count,
      location: [cluster.longitude / cluster.count, cluster.latitude / cluster.count] as LotteryOutlet['location'],
      type: cluster.type,
    }));
  };

  let gridSize = getClusterGridSize(zoom);
  let items = buildClusters(gridSize);
  while (items.length > MAX_RENDERED_MARKERS) {
    gridSize *= 1.6;
    items = buildClusters(gridSize);
  }

  return items;
}

function createLotteryOutletMarkers(
  map: AMapMap,
  AMap: AMapWithControls,
  outlets: LotteryOutlet[],
  onOutletSelect: (outlet: LotteryOutlet) => void,
) {
  const getOffset = (item: OutletMarkerItem, appearance: MarkerAppearance) => {
    const size = getOutletMarkerSize(item, appearance);
    return new AMap.Pixel(-size / 2, -size / 2);
  };
  const markersById = new Map<string, { marker: AMapMarker; signature: string; type: LotteryOutlet['type'] }>();
  const layerVisibility: Record<LotteryOutlet['type'], boolean> = { welfare: true, sports: true };
  const hoverInfoWindow = new AMap.InfoWindow({
    autoMove: false,
    closeWhenClickMap: true,
    isCustom: true,
    offset: new AMap.Pixel(0, -12),
  });
  let refreshTimer: ReturnType<typeof setTimeout> | undefined;
  let markerAppearanceKey = '';
  let hoveredMarkerId: string | undefined;

  const refresh = () => {
    const bounds = map.getBounds();
    const appearance = getMarkerAppearance(map.getZoom());
    const appearanceKey = `${appearance.size}:${appearance.iconSize}`;
    const shouldUpdateAppearance = markerAppearanceKey !== appearanceKey;
    const markerItems = getVisibleOutletMarkerItems(outlets, bounds, map.getZoom());
    const visibleMarkerIds = new Set<string>();
    const markersToAdd: AMapMarker[] = [];

    markerItems.forEach((item) => {
      visibleMarkerIds.add(item.id);
      const signature = `${item.id}:${item.count ?? 1}:${item.location[0]}:${item.location[1]}`;
      const content = item.outlet
        ? createOutletMarkerContent(item.outlet, appearance)
        : createOutletClusterContent(item);

      const current = markersById.get(item.id);
      if (current) {
        if (shouldUpdateAppearance || current.signature !== signature) {
          current.marker.setContent(content);
          current.marker.setPosition(item.location);
          current.marker.setOffset(getOffset(item, appearance));
          current.signature = signature;
        }
        if (layerVisibility[item.type]) current.marker.show();
        else current.marker.hide();
        return;
      }

      const marker = new AMap.Marker({
        position: item.location,
        content,
        offset: getOffset(item, appearance),
        title: item.outlet ? `${item.outlet.name}｜${item.outlet.address}` : `${item.type === 'welfare' ? '福彩' : '体彩'}网点 · ${item.count ?? 0} 家`,
        zIndex: 120,
      });
      marker.on('click', () => {
        if (item.outlet) {
          onOutletSelect(item.outlet);
          return;
        }
        map.setCenter(item.location, true);
        map.setZoom(Math.min(map.getZoom() + 2, 20), true);
      });
      const outlet = item.outlet;
      if (outlet) {
        marker.on('mouseover', () => {
          hoveredMarkerId = item.id;
          hoverInfoWindow.setContent(createOutletHoverContent(outlet));
          hoverInfoWindow.open(map, item.location);
        });
        marker.on('mouseout', () => {
          if (hoveredMarkerId !== item.id) return;
          hoverInfoWindow.close();
          hoveredMarkerId = undefined;
        });
      }
      if (!layerVisibility[item.type]) marker.hide();
      markersById.set(item.id, { marker, signature, type: item.type });
      markersToAdd.push(marker);
    });

    if (markersToAdd.length) map.add(markersToAdd);

    const markersToRemove: AMapMarker[] = [];
    markersById.forEach(({ marker }, markerId) => {
      if (visibleMarkerIds.has(markerId)) return;
      if (hoveredMarkerId === markerId) {
        hoverInfoWindow.close();
        hoveredMarkerId = undefined;
      }
      markersToRemove.push(marker);
      markersById.delete(markerId);
    });
    if (markersToRemove.length) map.remove(markersToRemove);
    markerAppearanceKey = appearanceKey;
  };

  const scheduleRefresh = () => {
    if (refreshTimer) clearTimeout(refreshTimer);
    refreshTimer = setTimeout(refresh, 120);
  };

  map.on('moveend', scheduleRefresh);
  map.on('zoomend', scheduleRefresh);
  refresh();

  return {
    destroy: () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      map.off('moveend', scheduleRefresh);
      map.off('zoomend', scheduleRefresh);
      hoverInfoWindow.close();
      const markers = [...markersById.values()].map(({ marker }) => marker);
      if (markers.length) map.remove(markers);
      markersById.clear();
    },
    setVisible: (type, visible) => {
      layerVisibility[type] = visible;
      markersById.forEach(({ marker, type: markerType }) => {
        if (markerType !== type) return;
        if (visible) marker.show();
        else marker.hide();
      });
    },
  } satisfies OutletLayerController;
}

function Lottery() {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<AMapMap | undefined>(undefined);
  const circleClass = useRef<AMapWithControls['Circle'] | undefined>(undefined);
  const locaRef = useRef<LocaContainer | undefined>(undefined);
  const outletLayerRef = useRef<OutletLayerController | undefined>(undefined);
  const [mapStatus, setMapStatus] = useState<MapStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [isMapReady, setIsMapReady] = useState(false);
  const [isTourEnabled, setIsTourEnabled] = useState(false);
  const [isLayerPanelVisible, setIsLayerPanelVisible] = useState(true);
  const [areSidePanelsVisible, setAreSidePanelsVisible] = useState(true);
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>(DEFAULT_LAYER_VISIBILITY);
  const [recommendationVisibility, setRecommendationVisibility] = useState<RecommendationVisibility>(DEFAULT_RECOMMENDATION_VISIBILITY);
  const [rankingScope, setRankingScope] = useState<RankingScope>({ level: 'province' });
  const [selectedOutlet, setSelectedOutlet] = useState<LotteryOutlet | undefined>(undefined);
  const layerVisibilityRef = useRef<LayerVisibility>(DEFAULT_LAYER_VISIBILITY);

  useEffect(() => {
    const key = import.meta.env.VITE_AMAP_KEY?.trim();

    if (!key) {
      setMapStatus('missing-key');
      return;
    }

    setMapStatus('loading');
    setIsMapReady(false);
    setLoadError('');

    if (__USE_AMAP_PROXY__) {
      window._AMapSecurityConfig = { serviceHost: `${window.location.origin}/_AMapService` };
    }

    let isMounted = true;
    let map: AMapMap | undefined;
    let clearSelectedOutlet: (() => void) | undefined;
    let syncRankingScope: (() => void) | undefined;

    loadAmapApi(key)
      .then((AMap: AMapWithControls) => {
        if (!isMounted || !mapContainerRef.current) return;

        const currentMap = new AMap.Map(mapContainerRef.current, {
          viewMode: '3D',
          zoom: DEFAULT_MAP_VIEW.zoom,
          center: DEFAULT_MAP_VIEW.center,
          pitch: DEFAULT_MAP_VIEW.pitch,
          rotation: DEFAULT_MAP_VIEW.rotation,
          zooms: [3, 20],
          mapStyle: 'amap://styles/light',
          showBuildingBlock: true,
          resizeEnable: true,
        });

        map = currentMap;
        currentMap.addControl(new AMap.Scale({ position: 'LB' }));
        currentMap.addControl(new AMap.ToolBar({ position: { right: '24px', bottom: '24px' } }));
        mapRef.current = currentMap;
        circleClass.current = AMap.Circle;
        syncRankingScope = () => {
          setRankingScope(getRankingScopeFromMap(currentMap.getCenter().toArray(), currentMap.getZoom()));
        };
        currentMap.on('moveend', syncRankingScope);
        currentMap.on('zoomend', syncRankingScope);
        clearSelectedOutlet = () => setSelectedOutlet(undefined);
        currentMap.on('click', clearSelectedOutlet);
        syncRankingScope();
        setMapStatus('ready');
        setIsMapReady(true);
        const outletLayer = createLotteryOutletMarkers(currentMap, AMap, lotteryOutlets, setSelectedOutlet);
        outletLayerRef.current = outletLayer;
        const visibility = layerVisibilityRef.current;
        outletLayer.setVisible('welfare', visibility.welfare);
        outletLayer.setVisible('sports', visibility.sports);
        currentMap.setFeatures(visibility.other ? MAP_FEATURES_WITH_POI : BASE_MAP_FEATURES);
      })
      .catch((error: unknown) => {
        if (!isMounted) return;
        setLoadError(getLoadErrorMessage(error));
        setMapStatus('error');
      });

    return () => {
      isMounted = false;
      locaRef.current?.viewControl.clearAnimates();
      locaRef.current = undefined;
      if (mapRef.current === map) mapRef.current = undefined;
      outletLayerRef.current?.destroy();
      outletLayerRef.current = undefined;
      if (map && syncRankingScope) {
        map.off('moveend', syncRankingScope);
        map.off('zoomend', syncRankingScope);
      }
      if (map && clearSelectedOutlet) map.off('click', clearSelectedOutlet);
      map?.destroy();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const Circle = circleClass.current;
    if (!isMapReady || !map || !Circle || !selectedOutlet || !areSidePanelsVisible || isTourEnabled) return;
    const profile = getAudienceProfile(selectedOutlet);
    const circle = new Circle({
      center: selectedOutlet.location, radius: profile.radius, bubble: true,
      strokeColor: '#2563eb', strokeWeight: 2, strokeOpacity: 0.8, strokeStyle: 'dashed',
      fillColor: '#3b82f6', fillOpacity: 0.1,
    });
    map.add(circle);
    return () => {
      if (mapRef.current === map) map.remove(circle);
    };
  }, [selectedOutlet, isMapReady, areSidePanelsVisible, isTourEnabled]);

  useEffect(() => {
    if (!isTourEnabled || !isMapReady || !mapRef.current) return;

    const key = import.meta.env.VITE_AMAP_KEY?.trim();
    if (!key) return;

    const map = mapRef.current;
    let isActive = true;

    void loadLocaApi(key)
      .then((Loca) => {
        if (!isActive) return;

        let loca = locaRef.current;
        if (!loca) {
          loca = new Loca.Container({ map });
          locaRef.current = loca;
          loca.animate.start();
        }
        return playLandmarkTour({ map, loca });
      })
      .then(() => {
        if (isActive) setIsTourEnabled(false);
      })
      .catch((error: unknown) => {
        if (isActive) console.error('Loca 镜头动画加载失败：', error);
      });

    return () => {
      isActive = false;
      locaRef.current?.viewControl.clearAnimates();
    };
  }, [isMapReady, isTourEnabled]);

  const handleLayerVisibilityChange = (layer: keyof LayerVisibility, visible: boolean) => {
    const nextVisibility = { ...layerVisibilityRef.current, [layer]: visible };
    layerVisibilityRef.current = nextVisibility;
    setLayerVisibility(nextVisibility);

    if (layer === 'other') {
      mapRef.current?.setFeatures(visible ? MAP_FEATURES_WITH_POI : BASE_MAP_FEATURES);
      return;
    }

    if (!visible && selectedOutlet?.type === layer) clearOutlet();
    outletLayerRef.current?.setVisible(layer, visible);
  };

  const handleRecommendationVisibilityChange = (layer: keyof RecommendationVisibility, visible: boolean) => {
    setRecommendationVisibility((currentVisibility) => ({ ...currentVisibility, [layer]: visible }));
  };

  const handleTourEnabledChange = (enabled: boolean) => {
    if (!enabled) {
      locaRef.current?.viewControl.clearAnimates();
      if (mapRef.current) resetMapView(mapRef.current);
    }
    setIsTourEnabled(enabled);
  };

  const clearOutlet = () => {
    setSelectedOutlet(undefined);
  };

  const handleResetMapView = () => {
    clearOutlet();
    locaRef.current?.viewControl.clearAnimates();
    setIsTourEnabled(false);
    if (mapRef.current) resetMapView(mapRef.current);
  };

  return (
    <div className="relative h-full overflow-hidden bg-[#dfe8ee]">
      <div ref={mapContainerRef} className="absolute inset-0" style={{ width: '100%', height: '100%' }} aria-label="彩票网点智能选址地图" />

      {mapStatus === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60 backdrop-blur-sm">
          <div className="flex items-center gap-3 rounded-xl bg-white/90 px-5 py-3 text-sm text-slate-600 shadow-lg">
            <Spin size="small" />
            正在加载地图…
          </div>
        </div>
      )}

      {(mapStatus === 'missing-key' || mapStatus === 'error') && (
        <div className="pointer-events-none absolute inset-x-4 top-6 z-20 flex justify-center">
          <Alert
            showIcon
            type={mapStatus === 'missing-key' ? 'info' : 'error'}
            title={mapStatus === 'missing-key' ? '等待配置高德地图 Key' : '地图加载失败'}
            description={mapStatus === 'missing-key' ? '请在 .env.local 填写 VITE_AMAP_KEY，保存后重启开发服务。' : loadError}
            className="max-w-md shadow-lg"
          />
        </div>
      )}

      <div className="pointer-events-none absolute inset-0 z-10 p-4 sm:p-6">
        {areSidePanelsVisible && (
          <div className="flex h-full justify-between gap-4 sm:gap-6">
            <LeftDashboardPanels outlets={lotteryOutlets} scope={rankingScope} />
            <RightInsightPanel
              outlets={lotteryOutlets}
              selectedOutlet={selectedOutlet}
              onClearSelected={clearOutlet}
            />
          </div>
        )}

        <div className="pointer-events-auto absolute bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-xl border border-white/75 bg-white/90 p-2 shadow-lg backdrop-blur-xl">
          <Button type="text" icon={<LuMapPinned />} aria-label="回到初始地图视图" title="回到初始地图视图" onClick={handleResetMapView} />
          <span className="h-5 w-px bg-slate-200" />
          <Button
            type="text"
            icon={<LuSettings />}
            aria-label={isLayerPanelVisible ? '收起图层控制面板' : '展开图层控制面板'}
            aria-pressed={isLayerPanelVisible}
            title={isLayerPanelVisible ? '收起图层控制面板' : '展开图层控制面板'}
            className={isLayerPanelVisible ? '!text-blue-600' : 'text-slate-500'}
            onClick={() => setIsLayerPanelVisible((visible) => !visible)}
          />
          <span className="h-5 w-px bg-slate-200" />
          <Button
            type="text"
            icon={<LuColumns2 />}
            aria-label={areSidePanelsVisible ? '收起左右悬浮面板' : '展开左右悬浮面板'}
            aria-pressed={areSidePanelsVisible}
            title={areSidePanelsVisible ? '收起左右悬浮面板' : '展开左右悬浮面板'}
            className={areSidePanelsVisible ? '!text-blue-600' : 'text-slate-500'}
            onClick={() => setAreSidePanelsVisible((visible) => !visible)}
          />
        </div>

        {isLayerPanelVisible && (
          <aside
            className={`pointer-events-auto absolute bottom-6 right-6 w-44 rounded-xl border border-white/75 bg-white/90 p-3 shadow-[0_10px_28px_rgba(15,23,42,0.14)] backdrop-blur-xl ${areSidePanelsVisible ? 'sm:right-[calc(min(21rem,32vw)+3rem)]' : 'sm:right-6'}`}
          >
            <section>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <LuLayers3 className="text-base text-blue-600" />
                图层控制
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-rose-400" />
                    福彩
                  </span>
                  <Switch
                    checked={layerVisibility.welfare}
                    size="small"
                    onChange={(checked) => handleLayerVisibilityChange('welfare', checked)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-sky-400" />
                    体彩
                  </span>
                  <Switch
                    checked={layerVisibility.sports}
                    size="small"
                    onChange={(checked) => handleLayerVisibilityChange('sports', checked)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-slate-400" />
                    其他
                  </span>
                  <Switch
                    checked={layerVisibility.other}
                    size="small"
                    onChange={(checked) => handleLayerVisibilityChange('other', checked)}
                  />
                </div>
              </div>
            </section>

            <section className="mt-3 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <LuMapPinned className="text-base text-blue-600" />
                推荐选址
              </div>
              <div className="mt-2 space-y-1.5">
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-rose-400" />
                    福彩
                  </span>
                  <Switch
                    checked={recommendationVisibility.welfare}
                    size="small"
                    onChange={(checked) => handleRecommendationVisibilityChange('welfare', checked)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-sky-400" />
                    体彩
                  </span>
                  <Switch
                    checked={recommendationVisibility.sports}
                    size="small"
                    onChange={(checked) => handleRecommendationVisibilityChange('sports', checked)}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 py-1">
                  <span className="flex items-center gap-2 text-sm text-slate-600">
                    <i className="h-2 w-2 rounded-full bg-emerald-400" />
                    合规
                  </span>
                  <Switch
                    checked={recommendationVisibility.compliance}
                    size="small"
                    onChange={(checked) => handleRecommendationVisibilityChange('compliance', checked)}
                  />
                </div>
              </div>
            </section>

            <section className="mt-3 border-t border-slate-100 pt-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <LuSlidersHorizontal className="text-base text-blue-600" />
                辅助控制
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 py-1">
                <span className="flex items-center gap-2 text-sm text-slate-600">
                  <LuClapperboard className="text-sm text-slate-400" />
                  镜头动画
                </span>
                <Switch
                  checked={isTourEnabled}
                  size="small"
                  aria-label="开启镜头动画"
                  onChange={handleTourEnabledChange}
                />
              </div>
            </section>
          </aside>
        )}
      </div>
    </div>
  );
}

export default Lottery;
