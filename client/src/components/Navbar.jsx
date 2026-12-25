import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X, Globe, ShoppingCart, Calendar } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const Navbar = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { t, i18n } = useTranslation();
    const location = useLocation();
    const [cartCount, setCartCount] = useState(0);
    const [showLang, setShowLang] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const langRef = useRef(null);

    useEffect(() => {
        const updateCount = () => {
            const items = JSON.parse(localStorage.getItem('cartItems') || '[]');
            setCartCount(items.reduce((acc, item) => acc + item.quantity, 0));
        };
        updateCount();
        window.addEventListener('storage', updateCount);
        window.addEventListener('cartUpdated', updateCount);
        return () => {
            window.removeEventListener('storage', updateCount);
            window.removeEventListener('cartUpdated', updateCount);
        };
    }, []);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 18);
        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (langRef.current && !langRef.current.contains(event.target)) {
                setShowLang(false);
            }
        };
        const handleEsc = (event) => {
            if (event.key === 'Escape') {
                setShowLang(false);
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, []);

    useEffect(() => {
        setIsOpen(false);
    }, [location.pathname]);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    const changeLanguage = (lng) => {
        i18n.changeLanguage(lng);
        setShowLang(false);
        setIsOpen(false);
    };

    const isActive = (path) => (location.pathname === path ? 'active' : '');
    const currentLang = (i18n.language || 'en').substring(0, 2).toUpperCase();

    const navLinks = [
        { to: '/', label: t('navbar.home') },
        { to: '/about', label: t('navbar.about') },
        { to: '/services', label: t('navbar.services') },
        { to: '/gallery', label: t('navbar.gallery') },
        { to: '/products', label: t('navbar.products') },
        { to: '/faq', label: t('navbar.faq') },
        { to: '/contact', label: t('navbar.contact') }
    ];

    return (
        <header className={`lux-navbar ${scrolled ? 'scrolled' : ''}`}>
            <div className="container lux-nav-inner">
                <Link to="/" className="lux-brand">
                    <span className="lux-brand-dot" aria-hidden="true" />
                    <span>Samy Locks</span>
                </Link>

                <nav className="lux-nav-links" aria-label="Main navigation">
                    {navLinks.map((link) => (
                        <Link
                            key={link.to}
                            to={link.to}
                            className={`lux-nav-link ${isActive(link.to)}`}
                        >
                            {link.label}
                        </Link>
                    ))}
                </nav>

                <div className="lux-nav-actions">
                    <Link to="/booking" className="lux-book-btn">
                        <Calendar size={15} />
                        <span>{t('navbar.bookBtn')}</span>
                    </Link>

                    <Link to="/checkout" className="lux-icon-action" aria-label="Shopping Cart">
                        <ShoppingCart size={19} />
                        {cartCount > 0 && <span className="lux-cart-badge tabular-nums">{cartCount}</span>}
                    </Link>

                    <div className="lux-lang-wrap" ref={langRef}>
                        <button
                            type="button"
                            className={`lux-lang-btn ${showLang ? 'open' : ''}`}
                            onClick={() => setShowLang((v) => !v)}
                            aria-label="Change Language"
                            aria-expanded={showLang}
                        >
                            <Globe size={16} />
                            <span>{currentLang}</span>
                        </button>
                        {showLang && (
                            <div className="lux-lang-menu">
                                {['en', 'fr', 'ar'].map((lng) => (
                                    <button
                                        key={lng}
                                        type="button"
                                        className={currentLang === lng.toUpperCase() ? 'active' : ''}
                                        onClick={() => changeLanguage(lng)}
                                    >
                                        {lng === 'en' ? 'English (EN)' : lng === 'fr' ? 'Français (FR)' : 'العربية (AR)'}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        className="lux-mobile-toggle"
                        onClick={() => setIsOpen((v) => !v)}
                        aria-label="Toggle Menu"
                        aria-expanded={isOpen}
                    >
                        {isOpen ? <X size={21} /> : <Menu size={21} />}
                    </button>
                </div>
            </div>

            {isOpen && (
                <div className="lux-mobile-drawer">
                    <div className="lux-mobile-links">
                        {navLinks.map((link) => (
                            <Link
                                key={link.to}
                                to={link.to}
                                className={`lux-mobile-link ${isActive(link.to)}`}
                            >
                                {link.label}
                            </Link>
                        ))}
                        <Link to="/track" className={`lux-mobile-link ${isActive('/track')}`}>
                            {t('navbar.track')}
                        </Link>
                    </div>
                    <Link to="/booking" className="lux-mobile-cta">
                        <Calendar size={17} />
                        <span>{t('navbar.bookBtn')}</span>
                    </Link>
                </div>
            )}
        </header>
    );
};

export default Navbar;
