'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function Sidebar() {
  const pathname = usePathname();
  const [stats, setStats] = useState({ totalVideos: 0, completedVideos: 0 });

  useEffect(() => {
    fetch('/api/videos?stats=true')
      .then((r) => r.json())
      .then((data) => {
        if (data.stats) setStats(data.stats);
      })
      .catch(() => {});
  }, [pathname]);

  const links = [
    { href: '/', icon: '🏠', label: 'Dashboard' },
    { href: '/generate', icon: '✨', label: 'Generate Video' },
    { href: '/gallery', icon: '🎬', label: 'Gallery' },
    { href: '/settings', icon: '⚙️', label: 'Settings' },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <Link href="/" className="sidebar-logo">
          <div className="sidebar-logo-icon">🎥</div>
          <div>
            <div className="sidebar-logo-text">AI VideoGen</div>
            <div className="sidebar-logo-sub">Personal Studio</div>
          </div>
        </Link>
      </div>

      <nav className="sidebar-nav">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={`sidebar-link ${pathname === link.href ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">{link.icon}</span>
            {link.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-stat">
          <span>Total Videos</span>
          <span className="sidebar-stat-value">{stats.totalVideos}</span>
        </div>
        <div className="sidebar-stat">
          <span>Completed</span>
          <span className="sidebar-stat-value">{stats.completedVideos}</span>
        </div>
      </div>
    </aside>
  );
}
