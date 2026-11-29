import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  Globe,
  Wind,
  Droplet,
  Flame,
  Cloud,
  Layers,
  Activity,
} from 'lucide-react';

const ELEMENTS = [
  {
    to: '/earth',
    label: { en: 'EARTH', hi: 'पृथ्वी' },
    icon: Globe,
    accent: 'var(--earth)',
    gradient: 'linear-gradient(135deg, var(--earth), #8b5e3c)',
  },
  {
    to: '/air',
    label: { en: 'AIR', hi: 'वायु' },
    icon: Wind,
    accent: 'var(--air)',
    gradient: 'linear-gradient(135deg, var(--air), #5dade2)',
  },
  {
    to: '/water',
    label: { en: 'WATER', hi: 'जल' },
    icon: Droplet,
    accent: 'var(--water)',
    gradient: 'linear-gradient(135deg, var(--water), #3498db)',
  },
  {
    to: '/fire',
    label: { en: 'FIRE', hi: 'अग्नि' },
    icon: Flame,
    accent: 'var(--fire)',
    gradient: 'linear-gradient(135deg, var(--fire), #e74c3c)',
  },
  {
    to: '/sky',
    label: { en: 'SKY', hi: 'आकाश' },
    icon: Cloud,
    accent: 'var(--sky)',
    gradient: 'linear-gradient(135deg, var(--sky), #85c1e9)',
  },
];

const Sidebar = ({ language = 'en', isOpen = true }) => {
  const location = useLocation();
  const isHi = language === 'hi';

  if (!isOpen) return null;

  return (
    <aside className="element-sidebar" aria-label="Element navigation" role="navigation">
      <div className="element-sidebar__header">
        <div className="element-sidebar__brand">
          <span className="element-sidebar__mark" aria-hidden="true">
            <Layers className="element-sidebar__mark-icon" />
          </span>
          <span className="element-sidebar__title">{isHi ? 'तत्व' : 'ELEMENTS'}</span>
        </div>
        <p className="element-sidebar__subtitle">
          {isHi ? 'पांच तत्व बुद्धि' : 'Five Elements Intelligence'}
        </p>
      </div>

      <nav className="element-sidebar__nav" aria-label="Element pages">
        <ul className="element-sidebar__list" role="list">
          {ELEMENTS.map((element) => {
            const isActive = location.pathname.startsWith(element.to);
            const Icon = element.icon;
            return (
              <li key={element.to} className="element-sidebar__list-item">
                <NavLink
                  to={element.to}
                  className={`element-sidebar__link${isActive ? ' is-active' : ''}`}
                  end={element.to === '/earth'}
                  style={{ '--element-accent': element.accent, '--element-gradient': element.gradient }}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className="element-sidebar__icon" aria-hidden="true">
                    <Icon className="element-sidebar__icon-svg" />
                  </span>
                  <span className="element-sidebar__label">{element.label[isHi ? 'hi' : 'en']}</span>
                  {isActive && (
                    <span className="element-sidebar__active-indicator" aria-hidden="true" />
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="element-sidebar__footer">
        <div className="element-sidebar__status">
          <span className="element-sidebar__status-dot" aria-hidden="true" />
          <span className="element-sidebar__status-text">
            {isHi ? 'सेवा सक्रिय' : 'Service Active'}
          </span>
        </div>
        <div className="element-sidebar__version">
          <Activity className="element-sidebar__version-icon" aria-hidden="true" />
          <span>{isHi ? 'संस्करण' : 'v'} 2.0.0</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;