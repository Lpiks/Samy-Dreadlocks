import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Award, Leaf, HeartHandshake, MapPin } from 'lucide-react';
import heroImage from '../assets/hero-main.png';

const About = () => {
    const { t } = useTranslation();

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('about.metaTitle')}</title>
                <meta name="description" content={t('about.metaDesc')} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('about.eyebrow')}</span>
                <h1>{t('about.title')}</h1>
                <p>{t('about.subtitle')}</p>
            </header>

            <section className="editorial-hero-box">
                <div>
                    <span className="section-eyebrow">{t('about.storyEyebrow')}</span>
                    <h2 className="editorial-heading" style={{ marginBottom: '1rem' }}>{t('about.storyTitle')}</h2>
                    <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{t('about.storyP1')}</p>
                    <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{t('about.storyP2')}</p>
                    <div className="hero-actions">
                        <Link to="/booking" className="btn-primary">{t('navbar.bookBtn')}</Link>
                        <Link to="/gallery" className="btn-outline-luxury">{t('home.viewGallery')}</Link>
                    </div>
                </div>
                <div>
                    <img src={heroImage} alt="Samy Locks Studio" loading="lazy" />
                </div>
            </section>

            <section className="features-grid" style={{ marginBottom: '3rem' }}>
                <div className="feature-card">
                    <Award size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                    <h3>{t('about.pillar1Title')}</h3>
                    <p>{t('about.pillar1Desc')}</p>
                </div>
                <div className="feature-card">
                    <Leaf size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                    <h3>{t('about.pillar2Title')}</h3>
                    <p>{t('about.pillar2Desc')}</p>
                </div>
                <div className="feature-card">
                    <HeartHandshake size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                    <h3>{t('about.pillar3Title')}</h3>
                    <p>{t('about.pillar3Desc')}</p>
                </div>
            </section>

            <section className="cta-banner">
                <MapPin size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                <h2>{t('about.visitTitle')}</h2>
                <p>{t('about.visitDesc')}</p>
                <Link to="/contact" className="btn-primary">{t('navbar.contact')}</Link>
            </section>
        </main>
    );
};

export default About;
