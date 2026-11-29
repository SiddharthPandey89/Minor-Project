import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppStore } from '../../app/store.jsx';
import { getTranslation } from '../../utils/i18n.js';

const Header = ({ brand = 'EARTH GEOINTELLIGENCE', language = 'en' }) => {
  const { state, dispatch } = useAppStore();
  const currentLanguage = state.ui?.language || language;
  const mobileOpen = state.ui?.sidebarOpen || false;
  const location = useLocation();

  const toggleMobile = () => dispatch({ type: 'SET_UI', payload: { sidebarOpen: !mobileOpen } });
  const closeMobile = () => dispatch({ type: 'SET_UI', payload: { sidebarOpen: false } });

  const handleLanguageChange = (event) => {
    dispatch({ type: 'SET_UI', payload: { language: event.target.value } });
  };

  const NAV_ITEMS = [
    { to: '/', label: getTranslation('nav.home', currentLanguage) },
    { to: '/dashboard', label: getTranslation('nav.dashboard', currentLanguage) },
    { to: '/explore', label: getTranslation('nav.explore', currentLanguage) },
    { to: '/analysis', label: getTranslation('nav.analysis', currentLanguage) },
    { to: '/history', label: getTranslation('nav.history', currentLanguage) },
    { to: '/compare', label: getTranslation('nav.compare', currentLanguage) },
    { to: '/ndvi', label: getTranslation('nav.ndvi', currentLanguage) },
    { to: '/risk', label: getTranslation('nav.risk', currentLanguage) },
    { to: '/reports', label: getTranslation('nav.reports', currentLanguage) },
    { to: '/about', label: getTranslation('nav.about', currentLanguage) },
  ];

  const brandLabel = getTranslation('header.brand', currentLanguage);
  const tagline = getTranslation('header.tagline', currentLanguage);
  const languageLabel = getTranslation('header.language', currentLanguage);
  const statusText = getTranslation('header.status', currentLanguage);

  return (
    <header className="topbar" role="banner">
      <Link to="/" className="brand" aria-label={getTranslation('header.brand', currentLanguage) + ' home'}>
        <img 
          src="/assets/panchtatva-logo.png" 
          alt={brandLabel} 
          className="brand__logo"
          width="64"
          height="64"
          style={{
            display: 'block',
            width: '64px',
            height: '64px',
            borderRadius: '12px',
            filter: 'drop-shadow(0 4px 8px rgba(255,107,107,0.4))'
          }}
        />
        <span className="brand__text">
          <strong>{brandLabel}</strong>
          <em>{tagline}</em>
        </span>
      </Link>

      <nav className="topbar__nav" aria-label="Primary">
        <button
          type="button"
          className="topbar__toggle"
          aria-label={getTranslation('common.close', currentLanguage)}
          aria-expanded={mobileOpen}
          onClick={toggleMobile}
        >
          <span />
          <span />
          <span />
        </button>
        <ul className={`topbar__menu${mobileOpen ? ' is-open' : ''}`}>
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={isActive ? 'topbar__link is-active' : 'topbar__link'}
                  onClick={closeMobile}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="topbar__actions">
        <label className="language-picker" htmlFor="language-select">
          {languageLabel}
          <select id="language-select" value={currentLanguage} onChange={handleLanguageChange}>
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
          </select>
        </label>
        <div className="topbar__status">
          <span className="status-dot" />{' '}
          {statusText}
        </div>
      </div>
    </header>
  );
};

export default Header;