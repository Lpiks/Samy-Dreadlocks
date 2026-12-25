import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Facebook, Instagram, Twitter, MapPin, Phone, Mail, ArrowUpRight } from 'lucide-react';

const Footer = () => {
    const { t } = useTranslation();

    return (
        <footer className="lux-footer">
            <div className="container">
                <div className="lux-footer-grid">
                    {/* Brand */}
                    <div className="lux-footer-brand">
                        <Link to="/" className="lux-brand">
                            <span className="lux-brand-dot" aria-hidden="true" />
                            <span>Samy Locks</span>
                        </Link>
                        <p>{t('footer.desc')}</p>
                        <div className="lux-footer-socials">
                            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                                <Instagram size={18} />
                            </a>
                            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook">
                                <Facebook size={18} />
                            </a>
                            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter">
                                <Twitter size={18} />
                            </a>
                        </div>
                    </div>

                    {/* Studio */}
                    <div className="lux-footer-col">
                        <h4>Studio</h4>
                        <ul>
                            <li><Link to="/">{t('navbar.home')}</Link></li>
                            <li><Link to="/about">{t('navbar.about')}</Link></li>
                            <li><Link to="/services">{t('navbar.services')}</Link></li>
                            <li><Link to="/gallery">{t('navbar.gallery')}</Link></li>
                            <li><Link to="/products">{t('navbar.products')}</Link></li>
                        </ul>
                    </div>

                    {/* Client Care */}
                    <div className="lux-footer-col">
                        <h4>{t('footer.explore')}</h4>
                        <ul>
                            <li><Link to="/booking">{t('navbar.bookBtn')}</Link></li>
                            <li><Link to="/track">{t('navbar.track')}</Link></li>
                            <li><Link to="/faq">{t('navbar.faq')}</Link></li>
                            <li><Link to="/contact">{t('navbar.contact')}</Link></li>
                        </ul>
                    </div>

                    {/* Contact */}
                    <div className="lux-footer-col">
                        <h4>{t('footer.contact')}</h4>
                        <div className="lux-footer-contact">
                            <span className="tabular-nums">
                                <Phone size={15} /> +213 555 123 456
                            </span>
                            <span>
                                <Mail size={15} /> contact@samylocks.com
                            </span>
                            <span>
                                <MapPin size={15} /> {t('contact.info.addressValue')}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="lux-footer-bottom">
                    <div className="lux-footer-legal">
                        <span>&copy; {new Date().getFullYear()} {t('footer.salonName')}. {t('footer.copyright')}</span>
                        <span className="lux-footer-dot">·</span>
                        <Link to="/privacy">{t('footer.privacy')}</Link>
                        <span className="lux-footer-dot">·</span>
                        <Link to="/terms">{t('footer.terms')}</Link>
                    </div>
                    <div className="lux-footer-credit">
                        {t('footer.built_with_passion')}{' '}
                        <a
                            href="https://abdelhadi-hammaz.netlify.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            AbdelhadiHammaz <ArrowUpRight size={13} />
                        </a>
                    </div>
                </div>
            </div>
        </footer>
    );
};

export default Footer;
