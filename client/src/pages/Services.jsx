import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Clock, Tag, Scissors, ArrowRight } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import api from '../utils/api';

import serviceTraditional from '../assets/service-traditional.png';
import serviceRetwist from '../assets/service-retwist.png';
import serviceInterlocking from '../assets/service-interlocking.png';
import serviceExtensions from '../assets/service-extensions.png';

const localImages = {
    'Traditional Locs': serviceTraditional,
    'Loc Retwist': serviceRetwist,
    'Interlocking': serviceInterlocking,
    'Loc Extensions': serviceExtensions
};

const ServiceMedia = ({ src, alt }) => {
    const [broken, setBroken] = useState(false);
    if (!src || broken) {
        return (
            <div className="preview-card-media">
                <div className="client-media-fallback">
                    <Scissors size={32} />
                </div>
            </div>
        );
    }
    return (
        <div className="preview-card-media">
            <img src={src} alt={alt} loading="lazy" onError={() => setBroken(true)} />
        </div>
    );
};

const Services = () => {
    const { t } = useTranslation();
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchServices = async () => {
            try {
                const res = await api.get('/api/services');
                const updated = (Array.isArray(res.data) ? res.data : []).map((service) => ({
                    ...service,
                    imageUrl: localImages[service.name] || service.imageUrl
                }));
                setServices(updated);
            } catch (err) {
                console.error('Failed to fetch services', err);
                setServices([]);
            } finally {
                setLoading(false);
            }
        };
        fetchServices();
    }, []);

    const canonicalUrl = typeof window !== 'undefined' ? `${window.location.origin}/services` : '/services';

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('metadata.services.title')}</title>
                <meta name="description" content={t('metadata.services.description')} />
                <link rel="canonical" href={canonicalUrl} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('home.servicesEyebrow')}</span>
                <h1>{t('services.title')}</h1>
                <p>{t('services.subtitle')}</p>
            </header>

            {loading ? (
                <div className="route-loader"><div className="loader"></div></div>
            ) : services.length === 0 ? (
                <div className="adm-empty">
                    <Scissors size={36} color="#d4a373" />
                    <p>No services available right now.</p>
                </div>
            ) : (
                <div className="preview-grid-4">
                    {services.map((service) => (
                        <Link key={service._id} to={`/services/${service._id}`} className="service-card-lux">
                            <ServiceMedia src={service.imageUrl} alt={service.name} />
                            <div className="preview-card-body">
                                <h3>{service.name}</h3>
                                <p>{service.description}</p>
                                <div className="preview-card-meta tabular-nums">
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                        <Tag size={14} /> {t('services.startingFrom')} {service.price} DZD
                                    </span>
                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--muted)', fontWeight: 500 }}>
                                        <Clock size={14} /> {service.duration}
                                    </span>
                                </div>
                                <div style={{ marginTop: '0.6rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary)', fontSize: '0.86rem', fontWeight: 600 }}>
                                    <span>{t('detail.viewDetails')}</span>
                                    <ArrowRight size={14} />
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </main>
    );
};

export default Services;
