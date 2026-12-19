import {
  FileImageOutlined,
  GithubOutlined,
  HeartOutlined,
  MoonOutlined,
  QuestionCircleOutlined,
  ReadOutlined,
  ReloadOutlined,
  SunOutlined,
} from '@ant-design/icons';
import { Button, Dropdown, Space, theme, type MenuProps } from 'antd';
import { useTranslation } from 'react-i18next';
import useThemeMenuItems from '../hooks/useThemeMenuItems';
import { useThemeName } from '../hooks/useThemeName';
import { sitePageUrl } from '../lib/native';
import { DONATE_URL, GITHUB_URL } from '../lib/support';
import LanguageDropdown from './LanguageDropdown';
import { truncateString } from '../lib/string';

// The static guide pages in public/.
const GUIDES = [
  { href: 'find-shimmer.html', labelKey: 'guide_find_shimmer' },
  { href: 'find-enchanted-sword.html', labelKey: 'guide_find_enchanted_sword' },
  { href: 'find-life-crystals.html', labelKey: 'guide_find_life_crystals' },
  { href: 'find-shadow-orbs.html', labelKey: 'guide_find_shadow_orbs' },
  { href: 'find-floating-islands.html', labelKey: 'guide_find_floating_islands' },
  { href: 'world-files.html', labelKey: 'guide_world_files' },
  { href: 'troubleshooting.html', labelKey: 'troubleshooting' },
] as const;

export interface MobileHeaderProps {
  /** Name of the currently loaded world, if any. */
  worldName?: unknown;
  worldLoaded: boolean;
  isWorldLoading: boolean;
  onOpenWorld: () => void;
  onReloadWorld: () => void;
}

/**
 * Compact app bar for phones: brand, the loaded world's name, and only the
 * actions that are not already in the bottom bar or the Help panel.
 */
export function MobileHeader({ worldName, worldLoaded, isWorldLoading, onOpenWorld, onReloadWorld }: MobileHeaderProps) {
  const { t } = useTranslation();
  const { isDarkMode, themeName } = useThemeName();
  const themeMenuItems = useThemeMenuItems();
  const { token: { colorBgBase } } = theme.useToken();

  const moreItems: NonNullable<MenuProps['items']> = [
    {
      key: 'support',
      icon: <HeartOutlined />,
      label: (
        <a href={DONATE_URL} target="_blank" rel="noopener noreferrer">{t('donate')}</a>
      ),
    },
    {
      key: 'github',
      icon: <GithubOutlined />,
      label: (
        <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">{t('star_on_github')}</a>
      ),
    },
    {
      key: 'about',
      label: (
        <a href={sitePageUrl('about.html')} target="_blank" rel="noopener noreferrer">{t('about')}</a>
      ),
    },
    {
      key: 'guides',
      icon: <ReadOutlined />,
      label: t('guides'),
      children: GUIDES.map(({ href, labelKey }) => ({
        key: href,
        label: (
          <a href={sitePageUrl(href)} target="_blank" rel="noopener noreferrer">{t(labelKey)}</a>
        ),
      })),
    },
  ];

  return (
    <div className="mobile-header" style={{ backgroundColor: colorBgBase }}>
      <div className="mobile-header-brand">
        <span className="mobile-header-title">TerraMap</span>
        {worldLoaded && typeof worldName === 'string' && (
          <span className="mobile-header-world" title={worldName}>{truncateString(worldName)}</span>
        )}
      </div>
      <Space size={4}>
        <Button
          type="primary"
          icon={<FileImageOutlined />}
          loading={isWorldLoading}
          aria-label={t('open_world_file')}
          onClick={onOpenWorld}
        />
        {worldLoaded && (
          <Button
            icon={<ReloadOutlined />}
            aria-label={t('shortcuts.reload_world')}
            loading={isWorldLoading}
            onClick={onReloadWorld}
          />
        )}
        <Dropdown menu={{ items: themeMenuItems, selectedKeys: [themeName] }} trigger={['click']}>
          <Button icon={isDarkMode ? <MoonOutlined /> : <SunOutlined />} aria-label={t('theme')} />
        </Dropdown>
        <LanguageDropdown />
        <Dropdown menu={{ items: moreItems }} trigger={['click']}>
          <Button type="text" icon={<QuestionCircleOutlined />} aria-label={t('about')} />
        </Dropdown>
      </Space>
    </div>
  );
}
