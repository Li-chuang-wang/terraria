import {
  ClearOutlined,
  CompassOutlined,
  ExpandOutlined,
  HighlightOutlined,
  MenuOutlined,
  ReloadOutlined,
  SaveOutlined,
  SearchOutlined,
  ZoomInOutlined,
  ZoomOutOutlined,
} from '@ant-design/icons';
import { Button, Popover, Space, Switch } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MaskOpacitySlider } from './MaskOpacitySlider';

/**
 * Bottom action bar shown on phones once a world is loaded. It replaces the
 * desktop navbar, which is hidden on small screens: every action a touch
 * user needs is reachable from here in a single tap or a short popover.
 */
export interface MobileNavProps {
  infoPaneOpen: boolean;
  isHighlighting: boolean;
  isWorldLoading: boolean;
  maskOpacity: number;
  onClearHighlight: () => void;
  onFindNext: () => void;
  onFindPrev: () => void;
  onGoToDungeon: () => void;
  onGoToSpawn: () => void;
  onGoToTile: () => void;
  onHideTileIndicator: () => void;
  onHighlightAll: () => void;
  onOpenBlocks: () => void;
  onReloadWorld: () => void;
  onResetZoom: () => void;
  onSaveImage: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  setInfoPaneOpen: (value: boolean) => void;
  setMaskOpacity: (value: number) => void;
  setShowPylons: (value: boolean) => void;
  setShowWires: (value: boolean) => void;
  showPylons: boolean;
  showWires: boolean;
  worldProperties: Record<string, unknown>;
}

export function MobileNav(props: MobileNavProps) {
  const { t } = useTranslation();
  const [moreOpen, setMoreOpen] = useState(false);

  const hasDungeon = typeof props.worldProperties.dungeonX === 'number' && typeof props.worldProperties.dungeonY === 'number';
  const hasSpawn = typeof props.worldProperties.spawnX === 'number' && typeof props.worldProperties.spawnY === 'number';

  const menuButton = (label: string, onClick: () => void, disabled = false, loading = false) => (
    <Button block disabled={disabled} loading={loading} onClick={onClick}>
      {label}
    </Button>
  );

  const moreContent = (
    <Space orientation="vertical" size={8} style={{ width: 240 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{t('show_info_pane')}</span>
        <Switch checked={props.infoPaneOpen} onChange={props.setInfoPaneOpen} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{t('shortcuts.toggle_wires')}</span>
        <Switch checked={props.showWires} onChange={props.setShowWires} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{t('shortcuts.toggle_pylons')}</span>
        <Switch checked={props.showPylons} onChange={props.setShowPylons} />
      </div>
      {menuButton(t('shortcuts.go_to_location'), () => { setMoreOpen(false); props.onGoToTile(); })}
      {menuButton(t('shortcuts.go_to_dungeon'), () => { setMoreOpen(false); props.onGoToDungeon(); }, !hasDungeon)}
      {menuButton(t('shortcuts.go_to_spawn'), () => { setMoreOpen(false); props.onGoToSpawn(); }, !hasSpawn)}
      {menuButton(t('shortcuts.hide_tile_indicator'), () => { setMoreOpen(false); props.onHideTileIndicator(); })}
      <div>
        <div style={{ marginBottom: 4 }}>{t('mask_opacity')}</div>
        <MaskOpacitySlider value={props.maskOpacity} onChange={props.setMaskOpacity} />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <Button block icon={<ReloadOutlined />} loading={props.isWorldLoading} onClick={() => { setMoreOpen(false); props.onReloadWorld(); }}>
          {t('shortcuts.reload_world')}
        </Button>
        <Button block icon={<SaveOutlined />} onClick={() => { setMoreOpen(false); props.onSaveImage(); }}>
          {t('save_image')}
        </Button>
      </div>
    </Space>
  );

  return (
    <div className="mobile-nav" role="toolbar" aria-label="TerraMap tools">
      <Popover open={moreOpen} onOpenChange={setMoreOpen} trigger="click" placement="top" content={moreContent}>
        <Button className="mobile-nav-icon" icon={<MenuOutlined />} aria-label={t('view')} />
      </Popover>
      <Button className="mobile-nav-icon" icon={<SearchOutlined />} aria-label={t('shortcuts.choose_blocks')}
        disabled={props.isWorldLoading} onClick={props.onOpenBlocks} />
      <Button className="mobile-nav-icon" icon={<HighlightOutlined />} aria-label={t('shortcuts.highlight_all_matching_blocks')}
        loading={props.isHighlighting} onClick={props.onHighlightAll} />
      <Button className="mobile-nav-icon" icon={<ClearOutlined />} aria-label={t('shortcuts.clear_highlighted_blocks')}
        disabled={props.isWorldLoading} onClick={props.onClearHighlight} />
      <Button className="mobile-nav-icon" icon={<CompassOutlined />} aria-label={t('shortcuts.find_previous_block')}
        disabled={props.isWorldLoading} onClick={props.onFindPrev} />
      <Button className="mobile-nav-icon" icon={<CompassOutlined rotate={180} />} aria-label={t('shortcuts.find_next_block')}
        disabled={props.isWorldLoading} onClick={props.onFindNext} />
      <Button className="mobile-nav-icon" icon={<ZoomInOutlined />} aria-label={t('shortcuts.zoom_in')} onClick={props.onZoomIn} />
      <Button className="mobile-nav-icon" icon={<ZoomOutOutlined />} aria-label={t('shortcuts.zoom_out')} onClick={props.onZoomOut} />
      <Button className="mobile-nav-icon" icon={<ExpandOutlined />} aria-label={t('shortcuts.zoom_to_fit')} onClick={props.onResetZoom} />
    </div>
  );
}
