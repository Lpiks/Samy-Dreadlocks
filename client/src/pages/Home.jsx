import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { motion } from 'framer-motion';
import { ArrowRight, Clock, Star, Sparkles, ShieldCheck, Heart } from 'lucide-react';
import api from '../utils/api';

import heroImage from '../assets/hero-main.png';
import serviceTraditional from '../assets/service-traditional.png';
import serviceRetwist from '../assets/service-retwist.png';
import serviceInterlocking from '../assets/service-interlocking.png';
import serviceExtensions from '../assets/service-extensions.png';
import gallery1 from '../assets/gallery-1.png';
import gallery2 from '../assets/gallery-2.png';
import gallery3 from '../assets/gallery-3.png';
import gallery4 from '../assets/gallery-4.png';

const localServiceImages = {
    'Traditional Locs': serviceTraditional,
    'Loc Retwist': serviceRetwist,
    'Interlocking': serviceInterlocking,
    'Loc Extensions': serviceExtensions
};

const fallbackServices = [
    { _id: 'traditional', name: 'Traditional Locs', description: 'Precision parting and natural loc foundation tailored to your hair texture.', price: 6000, duration: '3 hours', imageUrl: serviceTraditional },
    { _id: 'retwist', name: 'Loc Retwist', description: 'Clean root maintenance with organic oils for healthy, long-lasting growth.', price: 3500, duration: '90 min', imageUrl: serviceRetwist },
    { _id: 'interlocking', name: 'Interlocking', description: 'Secure root tightening ideal for active lifestyles and fine hair.', price: 4500, duration: '2 hours', imageUrl: serviceInterlocking },
    { _id: 'extensions', name: 'Loc Extensions', description: 'Seamless natural-looking length and volume crafted by specialists.', price: 15000, duration: '5 hours', imageUrl: serviceExtensions }
];

const galleryPreview = [gallery1, gallery2, gallery3, gallery4];

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' } }
};

const Home = () => {
    const { t } = useTranslation();
    const [services, setServices] = useState(fallbackServices);
    const [products, setProducts] = useState([]);

    useEffect(() => {
        const loadPreviewData = async () => {
            try {
                const [servicesRes, productsRes] = await Promise.allSettled([
                    api.get('/api/services'),
                    api.get('/api/products')
                ]);

                if (servicesRes.status === 'fulfilled' && Array.isArray(servicesRes.value.data) && servicesRes.value.data.length > 0) {
                    const mapped = servicesRes.value.data.slice(0, 4).map((svc) => ({
                        ...svc,
                        imageUrl: localServiceImages[svc.name] || svc.imageUrl || serviceTraditional
                    }));
                    setServices(mapped);
                }

                if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value.data)) {
                    setProducts(productsRes.value.data.slice(0, 4));
                }
            } catch (err) {
                console.error('Preview fetch error:', err);
            }
        };

        loadPreviewData();
    }, []);

    const canonicalUrl = typeof window !== 'undefined' ? `${window.location.origin}/` : '/';

    return (
        <main className="home-page">
            <Helmet>
                <title>Samy Locks | Professional Dreadlocks Styling & Maintenance</title>
                <meta name="description" content="Discover premium dreadlocks services, natural hair care products, and expert styling at Samy Locks in Algeria." />
                <link rel="canonical" href={canonicalUrl} />
            </Helmet>

            {/* Hero */}
            <header className="hero">
                <div className="hero-container container">
                    <motion.div
                        className="hero-content"
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                    >
                        <span className="section-eyebrow">{t('home.eyebrow')}</span>
                        <h1>{t('home.heroTitle')}</h1>
                        <p>{t('home.heroSubtitle')}</p>
                        <div className="hero-actions">
                            <Link to="/booking" className="btn-primary">{t('home.heroBtn')}</Link>
                            <Link to="/services" className="btn-outline-luxury">
                                {t('home.exploreServices')} <ArrowRight size={17} />
                            </Link>
                        </div>
                    </motion.div>
                    <motion.div
                        className="hero-image"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.7 }}
                    >
                        <img src={heroImage} alt="Professional Dreadlocks Styling" />
                    </motion.div>
                </div>
            </header>

            {/* Trust Stats Strip */}
            <section className="container">
                <motion.div
                    className="trust-strip"
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                >
                    <div className="trust-stat">
                        <div className="trust-stat-value tabular-nums">8+</div>
                        <div className="trust-stat-label">{t('home.statYears')}</div>
                    </div>
                    <div className="trust-stat">
                        <div className="trust-stat-value tabular-nums">1,200+</div>
                        <div className="trust-stat-label">{t('home.statClients')}</div>
                    </div>
                    <div className="trust-stat">
                        <div className="trust-stat-value tabular-nums">4.9 / 5</div>
                        <div className="trust-stat-label">{t('home.statRating')}</div>
                    </div>
                    <div className="trust-stat">
                        <div className="trust-stat-value tabular-nums">100%</div>
                        <div className="trust-stat-label">{t('home.statOrganic')}</div>
                    </div>
                </motion.div>
            </section>

            {/* Why Choose Us */}
            <section className="features-section container">
                <motion.div
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.2 }}
                >
                    <h2>{t('home.whyChooseUs')}</h2>
                    <div className="features-grid">
                        <div className="feature-card">
                            <Sparkles size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                            <h3>{t('home.expertStylists')}</h3>
                            <p>{t('home.expertStylistsDesc')}</p>
                        </div>
                        <div className="feature-card">
                            <ShieldCheck size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                            <h3>{t('home.premiumProducts')}</h3>
                            <p>{t('home.premiumProductsDesc')}</p>
                        </div>
                        <div className="feature-card">
                            <Heart size={28} color="#d4a373" style={{ marginBottom: '0.75rem' }} />
                            <h3>{t('home.relaxingVibe')}</h3>
                            <p>{t('home.relaxingVibeDesc')}</p>
                        </div>
                    </div>
                </motion.div>
            </section>

            {/* Featured Services */}
            <section className="editorial-section container">
                <div className="section-header-row">
                    <div>
                        <span className="section-eyebrow">{t('home.servicesEyebrow')}</span>
                        <h2>{t('home.servicesTitle')}</h2>
                        <p className="section-subtitle">{t('home.servicesSubtitle')}</p>
                    </div>
                    <Link to="/services" className="section-link">
                        {t('home.viewAllServices')} <ArrowRight size={16} />
                    </Link>
                </div>

                <div className="preview-grid-4">
                    {services.map((service) => {
                        const target = service._id && service._id.length > 15
                            ? `/services/${service._id}`
                            : '/services';
                        return (
                            <Link key={service._id} to={target} className="preview-card">
                                <div className="preview-card-media">
                                    <img src={service.imageUrl} alt={service.name} loading="lazy" />
                                </div>
                                <div className="preview-card-body">
                                    <h3>{service.name}</h3>
                                    <p>{service.description}</p>
                                    <div className="preview-card-meta tabular-nums">
                                        <span>{t('services.startingFrom')} {service.price} DZD</span>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--muted)', fontWeight: 500 }}>
                                            <Clock size={14} /> {service.duration}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </section>

            {/* Gallery Preview */}
            <section className="editorial-section container">
                <div className="section-header-row">
                    <div>
                        <span className="section-eyebrow">{t('home.galleryEyebrow')}</span>
                        <h2>{t('home.galleryTitle')}</h2>
                        <p className="section-subtitle">{t('home.gallerySubtitle')}</p>
                    </div>
                    <Link to="/gallery" className="section-link">
                        {t('home.viewGallery')} <ArrowRight size={16} />
                    </Link>
                </div>

                <div className="gallery-preview-grid">
                    {galleryPreview.map((imgSrc, idx) => (
                        <Link key={idx} to="/gallery" className="gallery-preview-item">
                            <img src={imgSrc} alt={`Samy Locks transformation ${idx + 1}`} loading="lazy" />
                        </Link>
                    ))}
                </div>
            </section>

            {/* Best-Selling Products (when API returns items) */}
            {products.length > 0 && (
                <section className="editorial-section container">
                    <div className="section-header-row">
                        <div>
                            <span className="section-eyebrow">{t('home.productsEyebrow')}</span>
                            <h2>{t('home.productsTitle')}</h2>
                            <p className="section-subtitle">{t('home.productsSubtitle')}</p>
                        </div>
                        <Link to="/products" className="section-link">
                            {t('home.shopAll')} <ArrowRight size={16} />
                        </Link>
                    </div>

                    <div className="preview-grid-4">
                        {products.map((product) => (
                            <Link key={product._id} to={`/products/${product._id}`} className="preview-card">
                                <div className="preview-card-media">
                                    <img
                                        src={product.image || gallery1}
                                        alt={product.name}
                                        loading="lazy"
                                    />
                                </div>
                                <div className="preview-card-body">
                                    <span className="section-eyebrow" style={{ marginBottom: 0 }}>{product.category}</span>
                                    <h3>{product.name}</h3>
                                    <p>{product.description}</p>
                                    <div className="preview-card-meta tabular-nums">
                                        <span>{Number(product.price).toFixed(2)} DZD</span>
                                        <span style={{ color: product.inStock ? '#86efac' : '#fca5a5', fontSize: '0.82rem' }}>
                                            {product.inStock ? t('home.inStock') : t('products.outOfStock')}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* Testimonials */}
            <section className="editorial-section container">
                <div className="section-header-row">
                    <div>
                        <span className="section-eyebrow">{t('home.testimonialsEyebrow')}</span>
                        <h2>{t('home.testimonialsTitle')}</h2>
                    </div>
                </div>
                <div className="testimonials-grid">
                    {[1, 2, 3].map((num) => (
                        <motion.article
                            key={num}
                            className="testimonial-card"
                            variants={fadeUp}
                            initial="hidden"
                            whileInView="visible"
                            viewport={{ once: true, amount: 0.25 }}
                        >
                            <div className="testimonial-stars" aria-label="5 out of 5 stars">
                                {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={16} fill="currentColor" />
                                ))}
                            </div>
                            <p className="testimonial-quote">"{t(`home.testimonial${num}Quote`)}"</p>
                            <span className="testimonial-author">— {t(`home.testimonial${num}Author`)}</span>
                        </motion.article>
                    ))}
                </div>
            </section>

            {/* Final CTA Banner */}
            <section className="container">
                <motion.div
                    className="cta-banner"
                    variants={fadeUp}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                >
                    <h2>{t('home.ctaTitle')}</h2>
                    <p>{t('home.ctaSubtitle')}</p>
                    <div className="hero-actions" style={{ justifyContent: 'center', marginTop: 0 }}>
                        <Link to="/booking" className="btn-primary">{t('home.ctaPrimary')}</Link>
                        <Link to="/faq" className="btn-outline-luxury">{t('home.ctaSecondary')}</Link>
                    </div>
                </motion.div>
            </section>
        </main>
    );
};

export default Home;
