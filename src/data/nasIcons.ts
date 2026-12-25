/**
 * 内置 NAS 生态图标库
 * 包含常见 NAS 应用的 SVG 图标
 * 使用 SVG data URL 格式，可直接用于 <img> 标签
 */

export interface NasAppIcon {
  id: string
  name: string
  category: string
  icon: string // SVG data URL
}

// 将 SVG 转换为 data URL
function svg(svgContent: string): string {
  return `data:image/svg+xml,${encodeURIComponent(svgContent)}`
}

export const NAS_APP_ICONS: NasAppIcon[] = [

  // ── 媒体 ──
  {
    id: 'emby',
    name: 'Emby',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#52B54B"/><path d="M7 7h3v10H7zm4 0h2l4 5-4 5h-2l4-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'jellyfin',
    name: 'Jellyfin',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00A4DC"/><path d="M12 4c-2.4 0-4.5 1.2-5.5 3.2C5.8 8.4 6 10 6 12s-.2 3.6.5 4.8C7.5 18.8 9.6 20 12 20s4.5-1.2 5.5-3.2c.7-1.2.5-2.8.5-4.8s.2-3.6-.5-4.8C16.5 5.2 14.4 4 12 4zm0 2c1.7 0 3.2.8 3.9 2.2.4.8.1 2.4.1 3.8s.3 3-.1 3.8C15.2 17.2 13.7 18 12 18s-3.2-.8-3.9-2.2c-.4-.8-.1-2.4-.1-3.8s-.3-3 .1-3.8C8.8 6.8 10.3 6 12 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'plex',
    name: 'Plex',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><path d="M8 4h3l5 8-5 8H8l5-8z" fill="#E5A00D"/></svg>`)
  },
  {
    id: 'kodi',
    name: 'Kodi',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#17B2E7"/><path d="M12 6l-6 6 6 6 6-6z" fill="#fff"/></svg>`)
  },
  {
    id: 'navidrome',
    name: 'Navidrome',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF6B6B"/><path d="M9 18V6l8 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'audiobookshelf',
    name: 'Audiobookshelf',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#7B68EE"/><path d="M6 5h3v14H6zm5 0h3v14h-3zm5 0h2v14h-2z" fill="#fff"/></svg>`)
  },
  {
    id: 'sonarr',
    name: 'Sonarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A6DBE"/><path d="M5 8l7 8 7-8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
  },
  {
    id: 'radarr',
    name: 'Radarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#24292E"/><path d="M5 8l7 8 7-8" stroke="#FFC230" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
  },
  {
    id: 'lidarr',
    name: 'Lidarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A6DBE"/><path d="M9 18V6l8 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'readarr',
    name: 'Readarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A6DBE"/><path d="M6 5h5v14H6zm7 0h5v14h-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'prowlarr',
    name: 'Prowlarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A6DBE"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 6v6l4 2" stroke="#fff" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'bazarr',
    name: 'Bazarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><path d="M6 6h12v3H6zm0 5h12v3H6zm0 5h12v3H6z" fill="#FFC230"/></svg>`)
  },
  {
    id: 'overseerr',
    name: 'Overseerr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>`)
  },
  {
    id: 'jellyseerr',
    name: 'Jellyseerr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00A4DC"/><circle cx="12" cy="12" r="7" fill="none" stroke="#fff" stroke-width="2"/><path d="M10 9l5 3-5 3z" fill="#fff"/></svg>`)
  },
  {
    id: 'tautulli',
    name: 'Tautulli',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E5A00D"/><path d="M4 18V8m4 10V6m4 12V10m4 8V4m4 14V8" stroke="#000" stroke-width="2"/></svg>`)
  },
  {
    id: 'ombi',
    name: 'Ombi',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3B82F6"/><circle cx="12" cy="12" r="6" fill="#fff"/><path d="M9 12l2 2 4-4" stroke="#3B82F6" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'komga',
    name: 'Komga',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><path d="M6 4h4v16H6zm8 0h4v16h-4z" fill="#FFC230"/></svg>`)
  },
  {
    id: 'kavita',
    name: 'Kavita',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#6B46C1"/><path d="M6 5h5v14H6zm7 0h5v14h-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'calibre',
    name: 'Calibre',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E64A19"/><path d="M5 6h6l2 2h6v10H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'calibre-web',
    name: 'Calibre-Web',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#455A64"/><path d="M5 6h6l2 2h6v10H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'tachidesk',
    name: 'Tachidesk',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><path d="M6 5h5v14H6zm7 0h5v14h-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'moviepilot',
    name: 'MoviePilot',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#7E22CE"/><path d="M8 5l8 7-8 7z" fill="#fff"/></svg>`)
  },
  {
    id: 'romm',
    name: 'Romm',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E1E1E"/><path d="M6 8h12v8H6z" fill="#FFC230"/><path d="M9 12h6" stroke="#1E1E1E" stroke-width="2"/></svg>`)
  },
  {
    id: 'gameyfin',
    name: 'Gameyfin',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><path d="M6 8h12v8H6z" fill="#fff"/><path d="M9 12h6" stroke="#1E88E5" stroke-width="2"/></svg>`)
  },
  {
    id: 'recyclarr',
    name: 'Recyclarr',
    category: '媒体',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A6DBE"/><path d="M7 7l10 10M17 7L7 17" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`)
  },

  // ── 下载 ──
  {
    id: 'qbittorrent',
    name: 'qBittorrent',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2E6DA4"/><path d="M12 4a8 8 0 100 16 8 8 0 000-16zm0 3a5 5 0 110 10 5 5 0 010-10z" fill="#fff"/><text x="12" y="15" text-anchor="middle" font-size="7" fill="#fff" font-family="sans-serif">qB</text></svg>`)
  },
  {
    id: 'transmission',
    name: 'Transmission',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#900"/><path d="M12 3l3 3-3 3-3-3zm0 6l4 4-4 4-4-4zm0 6l2 2-2 2-2-2z" fill="#fff"/></svg>`)
  },
  {
    id: 'aria2',
    name: 'Aria2',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0078D7"/><path d="M4 14l4-4 4 4 4-4 4 4v3H4z" fill="#fff"/></svg>`)
  },
  {
    id: 'deluge',
    name: 'Deluge',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0971B2"/><path d="M12 4c-3 4-5 6-5 9a5 5 0 0010 0c0-3-2-5-5-9z" fill="#fff"/></svg>`)
  },
  {
    id: 'sabnzbd',
    name: 'SABnzbd',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FFB119"/><path d="M4 14l4-4 4 4 4-4 4 4v3H4z" fill="#fff"/></svg>`)
  },
  {
    id: 'nzbget',
    name: 'NZBGet',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2196F3"/><path d="M6 6h12v3H6zm0 5h12v3H6zm0 5h12v3H6z" fill="#fff"/></svg>`)
  },
  {
    id: 'jdownloader',
    name: 'JDownloader',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1565C0"/><path d="M12 4v10m0 0l-4-4m4 4l4-4M5 19h14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`)
  },
  {
    id: 'motrix',
    name: 'Motrix',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 7v5l3 2" stroke="#fff" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'metube',
    name: 'Metube',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF0000"/><path d="M10 8l6 4-6 4z" fill="#fff"/></svg>`)
  },
  {
    id: 'yt-dlp',
    name: 'YT-DLP',
    category: '下载',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF0000"/><circle cx="12" cy="12" r="6" fill="#fff"/><path d="M10 10l4 2-4 2z" fill="#FF0000"/></svg>`)
  },

  // ── 文件 ──
  {
    id: 'nextcloud',
    name: 'Nextcloud',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0082C9"/><circle cx="7" cy="12" r="2.5" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="17" cy="12" r="2.5" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="7" r="2.5" fill="none" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'owncloud',
    name: 'ownCloud',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#041E42"/><circle cx="8" cy="10" r="3" fill="#fff"/><circle cx="15" cy="8" r="2.5" fill="#fff"/><circle cx="16" cy="13" r="3" fill="#fff"/></svg>`)
  },
  {
    id: 'seafile',
    name: 'Seafile',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF9E2C"/><path d="M12 5c-2 2-4 3-4 5s2 3 4 3 4-1 4-3-2-3-4-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'filerun',
    name: 'FileRun',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00B4A6"/><path d="M5 6h6l2 2h6v10H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'syncthing',
    name: 'Syncthing',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0891B2"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="6" cy="6" r="2" fill="#fff"/><circle cx="18" cy="18" r="2" fill="#fff"/><path d="M6 6l6 6 6 6" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'minio',
    name: 'MinIO',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#C72E49"/><path d="M5 12l3-3 3 3 3-3 3 3 3-3v6H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'truenas',
    name: 'TrueNAS',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0095D5"/><path d="M4 8l8-4 8 4-8 4z" fill="#fff"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'openmediavault',
    name: 'OpenMediaVault',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M4 9h16v6H4z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="8" cy="12" r="1" fill="#fff"/><circle cx="12" cy="12" r="1" fill="#fff"/><circle cx="16" cy="12" r="1" fill="#fff"/></svg>`)
  },
  {
    id: 'webdav',
    name: 'WebDAV',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#607D8B"/><path d="M4 6h16v12H4z" fill="none" stroke="#fff" stroke-width="2"/><path d="M4 10h16" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'filebrowser',
    name: 'File Browser',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0288D1"/><path d="M5 6h6l2 2h6v10H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'alist',
    name: 'AList',
    category: '文件',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><path d="M5 6h6l2 2h6v10H5z" fill="#fff"/><text x="12" y="16" text-anchor="middle" font-size="5" fill="#1E88E5" font-family="sans-serif">A</text></svg>`)
  },

  // ── 系统 ──
  {
    id: 'portainer',
    name: 'Portainer',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3FBCDD"/><path d="M6 8h3v3H6zm5 0h3v3h-3zm5 0h3v3h-3zM6 13h3v3H6zm5 0h3v3h-3zm5 0h3v3h-3z" fill="#fff"/></svg>`)
  },
  {
    id: 'dockge',
    name: 'Dockge',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3B82F6"/><path d="M4 8h16v8H4z" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 12h8" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'cockpit',
    name: 'Cockpit',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0066CC"/><circle cx="12" cy="12" r="5" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 7v5l3 2" stroke="#fff" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'webmin',
    name: 'Webmin',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#6B8E23"/><path d="M6 6h12v12H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 9h6v6H9z" fill="#fff"/></svg>`)
  },
  {
    id: 'yacht',
    name: 'Yacht',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#22D3EE"/><path d="M4 16l8-10 8 10z" fill="#fff"/><path d="M4 16h16v2H4z" fill="#fff"/></svg>`)
  },
  {
    id: 'lazydocker',
    name: 'LazyDocker',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2496ED"/><path d="M12 4c4 2 6 4 6 8s-2 8-6 8-6-4-6-8 2-6 6-8z" fill="#fff"/></svg>`)
  },
  {
    id: 'glances',
    name: 'Glances',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2C3E50"/><circle cx="12" cy="12" r="6" fill="none" stroke="#18BC9C" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#18BC9C"/></svg>`)
  },
  {
    id: 'netdata',
    name: 'Netdata',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00AB44"/><path d="M4 18V8m4 10V6m4 12V10m4 8V4m4 14V8" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'beszel',
    name: 'Beszel',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1F2937"/><circle cx="12" cy="12" r="5" fill="none" stroke="#10B981" stroke-width="2"/><path d="M12 9v3l2 1" stroke="#10B981" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'docker',
    name: 'Docker',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2496ED"/><path d="M4 12c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1v2c-2 0-2-1-4-1s-2 1-4 1-2-1-4-1-2 1-4 1z" fill="#fff"/><rect x="6" y="8" width="2" height="2" fill="#fff"/><rect x="9" y="8" width="2" height="2" fill="#fff"/><rect x="12" y="8" width="2" height="2" fill="#fff"/><rect x="9" y="5" width="2" height="2" fill="#fff"/></svg>`)
  },
  {
    id: 'podman',
    name: 'Podman',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 4c4 2 6 4 6 8s-2 8-6 8-6-4-6-8 2-6 6-8z" fill="#892CA0"/></svg>`)
  },
  {
    id: 'proxmox',
    name: 'Proxmox',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M4 18L12 6l8 12-8-6z" fill="#E57000"/></svg>`)
  },
  {
    id: 'heimdall',
    name: 'Heimdall',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#672D9C"/><path d="M12 4l8 4v8l-8 4-8-4V8z" fill="#fff"/></svg>`)
  },
  {
    id: 'dashy',
    name: 'Dashy',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1F2937"/><rect x="5" y="5" width="6" height="6" rx="1" fill="#10B981"/><rect x="13" y="5" width="6" height="6" rx="1" fill="#3B82F6"/><rect x="5" y="13" width="6" height="6" rx="1" fill="#F59E0B"/><rect x="13" y="13" width="6" height="6" rx="1" fill="#EF4444"/></svg>`)
  },
  {
    id: 'homarr',
    name: 'Homarr',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#7C3AED"/><path d="M5 12l3-7h8l3 7-7 7z" fill="#fff"/></svg>`)
  },
  {
    id: 'homepage',
    name: 'Homepage',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#18181B"/><path d="M4 11l8-7 8 7v9h-5v-5h-6v5H4z" fill="#fff"/></svg>`)
  },
  {
    id: 'unraid',
    name: 'Unraid',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF8C2D"/><path d="M4 16h4v-4H4zm6 0h4V8h-4zm6 0h4v-8h-4z" fill="#fff"/></svg>`)
  },
  {
    id: 'omv',
    name: 'OpenMediaVault',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#5F6979"/><path d="M5 6h14v3H5zm0 5h14v3H5zm0 5h14v3H5z" fill="#fff"/></svg>`)
  },
  {
    id: 'esxi',
    name: 'ESXi',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0091D7"/><path d="M4 9h16v6H4z" fill="#fff"/><text x="12" y="14" text-anchor="middle" font-size="5" fill="#0091D7" font-family="sans-serif">ESXi</text></svg>`)
  },
  {
    id: 'pve',
    name: 'PVE',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E57000"/><path d="M4 18L10 8l6 10M14 18l6-10" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
  },
  {
    id: 'dockstarter',
    name: 'DockSTARTer',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2496ED"/><path d="M5 8h14v8H5z" fill="#fff"/><path d="M8 12h8" stroke="#2496ED" stroke-width="2"/></svg>`)
  },
  {
    id: 'dozzle',
    name: 'Dozzle',
    category: '系统',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E1E1E"/><path d="M6 6h4v4H6zm8 0h4v4h-4zm-8 8h4v4H6zm8 0h4v4h-4z" fill="#10B981"/></svg>`)
  },

  // ── 智能家居 ──
  {
    id: 'homeassistant',
    name: 'Home Assistant',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#18BCF2"/><path d="M12 3l9 8h-2v9h-5v-5h-4v5H5v-9H3z" fill="#fff"/></svg>`)
  },
  {
    id: 'openhab',
    name: 'openHAB',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E64A19"/><path d="M6 12l6-6 6 6-6 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'domoticz',
    name: 'Domoticz',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#2196F3"/><path d="M12 4l8 7v9h-5v-5h-6v5H4v-9z" fill="#fff"/></svg>`)
  },
  {
    id: 'homebridge',
    name: 'Homebridge',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#491F59"/><path d="M12 3l9 8h-2v9h-5v-5h-4v5H5v-9H3z" fill="#fff"/></svg>`)
  },
  {
    id: 'iobroker',
    name: 'ioBroker',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3399CC"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M12 6v6l4 2" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'fhem',
    name: 'FHEM',
    category: '智能家居',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 3l9 8h-2v9h-5v-5h-4v5H5v-9H3z" fill="#FFC107"/></svg>`)
  },

  // ── 开发 ──
  {
    id: 'gitea',
    name: 'Gitea',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#609926"/><path d="M8 8h8v8H8z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="10" cy="10" r="1" fill="#fff"/><circle cx="14" cy="14" r="1" fill="#fff"/></svg>`)
  },
  {
    id: 'gitlab',
    name: 'GitLab',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#554488"/><path d="M12 18l-7-5 2-6 1.5 4 7 0 1.5-4 2 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'code-server',
    name: 'Code Server',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0098FF"/><path d="M9 8l-3 4 3 4m6-8l3 4-3 4" stroke="#fff" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'drone',
    name: 'Drone CI',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#212121"/><circle cx="12" cy="12" r="3" fill="#FF6B35"/><circle cx="6" cy="6" r="2" fill="#FF6B35"/><circle cx="18" cy="6" r="2" fill="#FF6B35"/><circle cx="6" cy="18" r="2" fill="#FF6B35"/><circle cx="18" cy="18" r="2" fill="#FF6B35"/></svg>`)
  },
  {
    id: 'forgejo',
    name: 'Forgejo',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF6600"/><path d="M8 8h8v8H8z" fill="none" stroke="#fff" stroke-width="2"/><circle cx="10" cy="10" r="1" fill="#fff"/><circle cx="14" cy="14" r="1" fill="#fff"/></svg>`)
  },
  {
    id: 'jenkins',
    name: 'Jenkins',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#D24939"/><path d="M12 4c-2 0-3 1-3 3v3l-2 2v6h10v-6l-2-2V7c0-2-1-3-3-3z" fill="#fff"/></svg>`)
  },
  {
    id: 'woodpecker',
    name: 'Woodpecker CI',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M6 8h12v8H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 12h6" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'n8n',
    name: 'n8n',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><circle cx="6" cy="12" r="2" fill="#FF6D5A"/><circle cx="12" cy="6" r="2" fill="#FF6D5A"/><circle cx="18" cy="12" r="2" fill="#FF6D5A"/><path d="M6 12h12M12 6v12" stroke="#FF6D5A" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'hoppscotch',
    name: 'Hoppscotch',
    category: '开发',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M4 8l8-4 8 4-8 4z" fill="#10B981"/><path d="M4 12l8 4 8-4M4 16l8 4 8-4" stroke="#10B981" stroke-width="1.5" fill="none"/></svg>`)
  },

  // ── 相册 ──
  {
    id: 'immich',
    name: 'Immich',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#8B5CF6"/><circle cx="9" cy="10" r="2" fill="#fff"/><path d="M5 18l4-5 3 3 3-4 4 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'photoprism',
    name: 'PhotoPrism',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><circle cx="12" cy="12" r="6" fill="none" stroke="#FF6B00" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="#FF6B00"/></svg>`)
  },
  {
    id: 'lychee',
    name: 'Lychee',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E0477E"/><circle cx="12" cy="10" r="4" fill="#fff"/><path d="M8 16h8v2H8z" fill="#fff"/></svg>`)
  },
  {
    id: 'mt-photos',
    name: 'MT Photos',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF6B35"/><circle cx="9" cy="10" r="2" fill="#fff"/><path d="M5 18l4-5 3 3 3-4 4 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'chevereto',
    name: 'Chevereto',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A73E8"/><circle cx="12" cy="10" r="3" fill="#fff"/><path d="M5 18l4-5 3 3 3-4 4 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'piwigo',
    name: 'Piwigo',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3CB371"/><circle cx="9" cy="10" r="2" fill="#fff"/><path d="M5 18l4-5 3 3 3-4 4 6z" fill="#fff"/></svg>`)
  },
  {
    id: 'librephotos',
    name: 'LibrePhotos',
    category: '相册',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#4CAF50"/><circle cx="9" cy="10" r="2" fill="#fff"/><path d="M5 18l4-5 3 3 3-4 4 6z" fill="#fff"/></svg>`)
  },

  // ── 笔记 ──
  {
    id: 'joplin',
    name: 'Joplin',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0078D7"/><path d="M8 6h6l2 2v10H8z" fill="#fff"/><path d="M10 10h4M10 13h4" stroke="#0078D7" stroke-width="1"/></svg>`)
  },
  {
    id: 'outline',
    name: 'Outline',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><path d="M6 6h12v2H6zm0 4h8v2H6zm0 4h12v2H6zm0 4h6v2H6z" fill="#fff"/></svg>`)
  },
  {
    id: 'bookstack',
    name: 'BookStack',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0288D1"/><path d="M6 5h5v14H6zm7 0h5v14h-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'trilium',
    name: 'Trilium',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M6 6h12v12H6z" fill="none" stroke="#FFC107" stroke-width="2"/><path d="M9 9h6M9 12h6M9 15h4" stroke="#FFC107" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'memos',
    name: 'Memos',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M6 6h12v12H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 10h6M9 13h6M9 16h3" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'affine',
    name: 'AFFiNE',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M6 6h12v12H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 9l6 6M15 9l-6 6" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'logseq',
    name: 'Logseq',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#002B36"/><circle cx="12" cy="12" r="5" fill="#268BD2"/><path d="M12 9v6M9 12h6" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'appflowy',
    name: 'AppFlowy',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#8B5CF6"/><path d="M6 6h12v12H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 10h6M9 13h4" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'siyuan',
    name: '思源笔记',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><path d="M6 6h12v2H6zm0 4h12v2H6zm0 4h12v2H6zm0 4h6v2H6z" fill="#fff"/></svg>`)
  },
  {
    id: 'wallabag',
    name: 'Wallabag',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#3B82F6"/><path d="M6 6h12v12H6z" fill="#fff"/><path d="M9 9h6v6H9z" fill="#3B82F6"/></svg>`)
  },
  {
    id: 'freshrss',
    name: 'FreshRSS',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF8800"/><circle cx="6" cy="18" r="2" fill="#fff"/><path d="M4 12c4 0 8 4 8 8M4 6c8 0 14 6 14 14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`)
  },
  {
    id: 'miniflux',
    name: 'Miniflux',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF5722"/><path d="M4 12c4 0 8 4 8 8M4 6c8 0 14 6 14 14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="6" cy="18" r="2" fill="#fff"/></svg>`)
  },
  {
    id: 'rss-bridge',
    name: 'RSS Bridge',
    category: '笔记',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E91E63"/><circle cx="6" cy="18" r="2" fill="#fff"/><path d="M4 12c4 0 8 4 8 8M4 6c8 0 14 6 14 14" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`)
  },

  // ── 监控 ──
  {
    id: 'grafana',
    name: 'Grafana',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#F46800"/><path d="M12 4c-3 0-5 2-5 5 0 1 0 2 1 3-1 0-2 1-2 2v3c0 1 1 2 2 2h8c1 0 2-1 2-2v-3c0-1-1-2-2-2 1-1 1-2 1-3 0-3-2-5-5-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'prometheus',
    name: 'Prometheus',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E6522C"/><circle cx="12" cy="12" r="4" fill="#fff"/><path d="M12 4v4M12 16v4M4 12h4M16 12h4" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'uptime-kuma',
    name: 'Uptime Kuma',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#5CDD8B"/><path d="M4 12l4 4 12-12" stroke="#fff" stroke-width="3" fill="none"/></svg>`)
  },
  {
    id: 'healthchecks',
    name: 'Healthchecks',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00A1E0"/><path d="M3 12h4l2-6 4 12 2-6h6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
  },
  {
    id: 'statping',
    name: 'Statping',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 12l2 2 4-4" stroke="#fff" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'loki',
    name: 'Loki',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#F2A900"/><path d="M6 6h12v3H6zm0 5h12v3H6zm0 5h12v3H6z" fill="#fff"/></svg>`)
  },
  {
    id: 'dashdot',
    name: 'dashdot',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#18181B"/><path d="M4 16l4-6 4 4 4-8 4 6" stroke="#10B981" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`)
  },
  {
    id: 'phpsysinfo',
    name: 'phpSysInfo',
    category: '监控',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#777BB4"/><path d="M4 18V8m4 10V6m4 12V10m4 8V4m4 14V8" stroke="#fff" stroke-width="2"/></svg>`)
  },

  // ── 安全 ──
  {
    id: 'vaultwarden',
    name: 'Vaultwarden',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#175DDC"/><path d="M12 4l6 2v6c0 4-3 7-6 8-3-1-6-4-6-8V6z" fill="#fff"/></svg>`)
  },
  {
    id: 'adguard',
    name: 'AdGuard Home',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#68BC71"/><path d="M12 4l6 2v6c0 4-3 7-6 8-3-1-6-4-6-8V6z" fill="#fff"/><path d="M9 12l2 2 4-4" stroke="#68BC71" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'pihole',
    name: 'Pi-hole',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#960606"/><circle cx="12" cy="12" r="6" fill="#fff"/><circle cx="12" cy="12" r="2" fill="#960606"/></svg>`)
  },
  {
    id: 'authelia',
    name: 'Authelia',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><circle cx="12" cy="12" r="6" fill="none" stroke="#FFC107" stroke-width="2"/><path d="M9 12l2 2 4-4" stroke="#FFC107" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'authentik',
    name: 'Authentik',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FD4B2D"/><path d="M12 4l6 2v6c0 4-3 7-6 8-3-1-6-4-6-8V6z" fill="#fff"/></svg>`)
  },
  {
    id: 'keycloak',
    name: 'Keycloak',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><circle cx="12" cy="12" r="6" fill="none" stroke="#FFC107" stroke-width="2"/><path d="M12 9v3l2 1" stroke="#FFC107" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'bitwarden',
    name: 'Bitwarden',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#175DDC"/><path d="M12 4l6 2v6c0 4-3 7-6 8-3-1-6-4-6-8V6z" fill="#fff"/></svg>`)
  },
  {
    id: 'vault',
    name: 'Vault',
    category: '安全',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><path d="M12 4l6 2v6c0 4-3 7-6 8-3-1-6-4-6-8V6z" fill="#FFD814"/></svg>`)
  },

  // ── 数据库 ──
  {
    id: 'adminer',
    name: 'Adminer',
    category: '数据库',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M5 6h14v3H5zm0 5h14v3H5zm0 5h14v3H5z" fill="#FFC107"/></svg>`)
  },
  {
    id: 'phpmyadmin',
    name: 'phpMyAdmin',
    category: '数据库',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#6C7EB7"/><path d="M4 6h16v12H4z" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 10l2 2-2 2m4 0l2-2 2 2" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'pgadmin',
    name: 'pgAdmin',
    category: '数据库',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#336791"/><path d="M12 4c-3 0-5 2-5 5 0 2 1 3 2 4-1 1-2 2-2 4 0 2 2 3 5 3s5-1 5-3c0-2-1-3-2-4 1-1 2-2 2-4 0-3-2-5-5-5z" fill="#fff"/></svg>`)
  },
  {
    id: 'mongo-express',
    name: 'Mongo Express',
    category: '数据库',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 4c-2 4-4 6-4 9s2 7 4 7 4-4 4-7-2-5-4-9z" fill="#4DB33D"/></svg>`)
  },

  // ── 通信 ──
  {
    id: 'mattermost',
    name: 'Mattermost',
    category: '通信',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0058CC"/><path d="M8 6h3v9H8zm5 0h3v9h-3z" fill="#fff"/></svg>`)
  },
  {
    id: 'rocketchat',
    name: 'Rocket.Chat',
    category: '通信',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 5c-4 0-7 3-7 6 0 2 1 4 3 5l-1 3 3-2c1 0 1 0 2 0s1 0 2 0l3 2-1-3c2-1 3-3 3-5 0-3-3-6-7-6z" fill="#F5455C"/></svg>`)
  },
  {
    id: 'matrix',
    name: 'Matrix',
    category: '通信',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M5 4v16M19 4v16M8 8v8M11 8v8M14 8v8M17 8v8" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'element',
    name: 'Element',
    category: '通信',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0DBD8B"/><circle cx="12" cy="12" r="6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="#fff"/></svg>`)
  },

  // ── 网络 ──
  {
    id: 'nginx-proxy-manager',
    name: 'Nginx Proxy Manager',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#009639"/><path d="M4 8h16v8H4z" fill="none" stroke="#fff" stroke-width="2"/><path d="M8 12h8" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'traefik',
    name: 'Traefik',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#24A1C1"/><path d="M4 18l8-12 8 12z" fill="#fff"/></svg>`)
  },
  {
    id: 'caddy',
    name: 'Caddy',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1F8CCB"/><circle cx="12" cy="12" r="6" fill="#fff"/><path d="M9 12l2 2 4-4" stroke="#1F8CCB" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'cloudflare-tunnel',
    name: 'Cloudflare Tunnel',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#F38020"/><path d="M4 18l8-12 8 12z" fill="#fff"/></svg>`)
  },
  {
    id: 'zerotier',
    name: 'ZeroTier',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FFB719"/><circle cx="12" cy="12" r="3" fill="#000"/><circle cx="12" cy="12" r="7" fill="none" stroke="#000" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'tailscale',
    name: 'Tailscale',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#000"/><circle cx="8" cy="12" r="2" fill="#fff"/><circle cx="16" cy="12" r="2" fill="#fff"/><path d="M10 12h4" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'wireguard',
    name: 'WireGuard',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#88171A"/><path d="M12 4l6 3v6c0 4-3 6-6 7-3-1-6-3-6-7V7z" fill="#fff"/></svg>`)
  },
  {
    id: 'wg-easy',
    name: 'WG Easy',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#88171A"/><path d="M12 4l6 3v6c0 4-3 6-6 7-3-1-6-3-6-7V7z" fill="#fff"/><path d="M9 12l2 2 4-4" stroke="#88171A" stroke-width="2" fill="none"/></svg>`)
  },
  {
    id: 'unifi',
    name: 'UniFi',
    category: '网络',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0559C9"/><path d="M4 12c0-4 4-8 8-8s8 4 8 8" stroke="#fff" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="3" fill="#fff"/></svg>`)
  },

  // ── 生活 ──
  {
    id: 'mealie',
    name: 'Mealie',
    category: '生活',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#E58E26"/><path d="M8 10c0-3 2-5 4-5s4 2 4 5v8H8z" fill="#fff"/></svg>`)
  },
  {
    id: 'wallos',
    name: 'Wallos',
    category: '生活',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><circle cx="12" cy="12" r="5" fill="#fff"/><path d="M12 7v5l3 2" stroke="#1E88E5" stroke-width="2" fill="none"/></svg>`)
  },

  // ── 办公 ──
  {
    id: 'paperless',
    name: 'Paperless',
    category: '办公',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#17554A"/><path d="M7 4h7l4 4v12H7z" fill="#fff"/><path d="M14 4v4h4" fill="#17554A"/></svg>`)
  },

  // ── 知名 ──
  {
    id: 'github',
    name: 'GitHub',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 4c-4 0-8 3-8 8 0 4 2 6 5 7 0-1 0-1 0-2-2 0-3-1-3-2 0-1 0-1 1-1 0-1-1-2-1-3 0-1 0-2 1-3 0 0 0-1 1 0 1 0 2 0 4 0s3 0 4 0c1-1 1 0 1 0 1 1 1 2 1 3 0 1-1 2-1 3 1 0 1 0 1 1 0 1-1 2-3 2 0 1 0 1 0 2 3-1 5-3 5-7 0-5-4-8-8-8z" fill="#fff"/></svg>`)
  },
  {
    id: 'youtube',
    name: 'YouTube',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FF0000"/><path d="M9 7l8 5-8 5z" fill="#fff"/></svg>`)
  },
  {
    id: 'bilibili',
    name: 'Bilibili',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#00A1D6"/><path d="M6 8h12v8H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 12l2 1-2 1zm6 0l-2 1 2 1z" fill="#fff"/></svg>`)
  },
  {
    id: 'netflix',
    name: 'Netflix',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M8 4h3v16H8zm5 0h3v16h-3z" fill="#E50914"/></svg>`)
  },
  {
    id: 'spotify',
    name: 'Spotify',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1DB954"/><circle cx="12" cy="12" r="6" fill="none" stroke="#1A1A1A" stroke-width="2"/><path d="M8 10c2-1 6-1 8 0M9 13c2-1 4-1 6 0" stroke="#1A1A1A" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'apple-music',
    name: 'Apple Music',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#FA243C"/><path d="M9 7l8-2v10c0 2-1 3-3 3s-3-1-3-3 1-3 3-3 1 0 1 0V9l-4 1v7" stroke="#fff" stroke-width="1.5" fill="none"/></svg>`)
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#10A37F"/><circle cx="12" cy="12" r="5" fill="#fff"/><path d="M9 12h6M12 9v6" stroke="#10A37F" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'claude',
    name: 'Claude',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#D97757"/><path d="M6 8h12v8H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 12h6" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'gemini',
    name: 'Gemini',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M12 4l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#4285F4"/></svg>`)
  },
  {
    id: 'wechat',
    name: 'Wechat',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#07C160"/><circle cx="9" cy="10" r="4" fill="#fff"/><circle cx="15" cy="14" r="3" fill="#fff"/><circle cx="8" cy="9" r="1" fill="#07C160"/><circle cx="10" cy="9" r="1" fill="#07C160"/></svg>`)
  },
  {
    id: 'telegram',
    name: 'Telegram',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0088CC"/><path d="M5 12l13-5-2 11-4-3-2 3-1-4z" fill="#fff"/></svg>`)
  },
  {
    id: 'discord',
    name: 'Discord',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#5865F2"/><circle cx="9" cy="11" r="1.5" fill="#fff"/><circle cx="15" cy="11" r="1.5" fill="#fff"/><path d="M6 8c2-1 4-1 6-1s4 0 6 1c1 2 1 5 1 7-1 1-2 1-3 1l-1-2c1 0 2 0 2-1-2 1-3 1-5 1s-3 0-5-1c0 1 1 1 2 1l-1 2c-1 0-2 0-3-1 0-2 0-5 1-7z" fill="#fff"/></svg>`)
  },
  {
    id: 'gmail',
    name: 'Gmail',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#fff"/><path d="M4 6h16v12H4z" fill="#EA4335"/><path d="M4 6l8 6 8-6" fill="none" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'outlook',
    name: 'Outlook',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#0078D4"/><path d="M4 6h16v12H4z" fill="none" stroke="#fff" stroke-width="2"/><path d="M4 6l8 6 8-6" fill="none" stroke="#fff" stroke-width="2"/></svg>`)
  },
  {
    id: 'notion',
    name: 'Notion',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M6 6h12v12H6z" fill="none" stroke="#fff" stroke-width="2"/><path d="M9 9l6 6M15 9l-6 6" stroke="#fff" stroke-width="1.5"/></svg>`)
  },
  {
    id: 'vercel',
    name: 'Vercel',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1A1A1A"/><path d="M4 18L12 6l8 12z" fill="#fff"/></svg>`)
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    category: '知名',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#F38020"/><path d="M4 16c0-2 2-3 4-3 0-2 2-4 5-4s5 2 5 4c2 0 4 1 4 3s-2 3-4 3H8c-2 0-4-1-4-3z" fill="#fff"/></svg>`)
  },

  // ── 其他 ──
  {
    id: 'archisteamfarm',
    name: 'ArchiSteamFarm',
    category: '其他',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#171A21"/><circle cx="12" cy="12" r="5" fill="#fff"/><path d="M10 10l4 2-4 2z" fill="#171A21"/></svg>`)
  },
  {
    id: 'steam',
    name: 'Steam',
    category: '其他',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#171A21"/><circle cx="12" cy="12" r="5" fill="#fff"/><circle cx="12" cy="12" r="2" fill="#171A21"/></svg>`)
  },
  {
    id: 'gamedig',
    name: 'GameDig',
    category: '其他',
    icon: svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24"><rect width="24" height="24" rx="4" fill="#1E88E5"/><path d="M6 8h12v8H6z" fill="#fff"/><path d="M9 12h6" stroke="#1E88E5" stroke-width="2"/></svg>`)
  },
]

// 获取所有分类
export const NAS_ICON_CATEGORIES = Array.from(new Set(NAS_APP_ICONS.map(i => i.category)))
