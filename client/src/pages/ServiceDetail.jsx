import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Clock, Tag, CheckCircle2, Calendar } from 'lucide-react';
import api from '../utils/api';

import serviceTraditional from '../assets/service-traditional.png';
import serviceRetwist from '../assets/service-retwist.png';
import serviceInterlocking from '../assets/service-interlocking.png';
import serviceExtensions from '../assets/service-extensions.png';

const localServiceImages = {
    'Traditional Locs': serviceTraditional,
    'Loc Retwist': serviceRetwist,
    'Interlocking': serviceInterlocking,
    'Loc Extensions': serviceExtensions
};

const ServiceDetail = () => {
    const { id } = useParams();
    const { t } = useTranslation();
    const [service, setService] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchService = async () => {
            setLoading(true);
            try {
                const res = await api.get(`/api/services/${id}`);
                const data = res.data;
                setService({
                    ...data,
                    imageUrl: localServiceImages[data.name] || data.imageUrl || serviceTraditional
                });
            } catch (err) {
                console.error('Failed to load service', err);
                setService(null);
            } finally {
                setLoading(false);
            }
        };
        fetchService();
    }, [id]);

    if (loading) {
        return <div className="route-loader"><div className="loader"></div></div>;
    }

    if (!service) {
        return (
            <main className="editorial-page container" style={{ textAlign: 'center' }}>
                <h1>{t('detail.notFound')}</h1>
                <Link to="/services" className="btn-primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
                    {t('detail.backToServices')}
                </Link>
            </main>
        );
    }

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{service.name} | Samy Locks</title>
                <meta name="description" content={service.description} />
            </Helmet>

            <Link to="/services" className="back-link">
                <ArrowLeft size={16} /> {t('detail.backToServices')}
            </Link>

            <section className="detail-layout">
                <div className="detail-media">
                    <img src={service.imageUrl} alt={service.name} />
                </div>

                <div className="detail-body">
                    <span className="section-eyebrow" style={{ marginBottom: 0 }}>{t('services.title')}</span>
                    <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>{service.name}</h1>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center' }}>
                        <div className="detail-price tabular-nums" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                            <Tag size={22} /> {t('services.startingFrom')} {service.price} DZD
                        </div>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: 'var(--muted)' }}>
                            <Clock size={18} color="#d4a373" /> {service.duration}
                        </span>
                    </div>
                    <p style={{ margin: '-0.5rem 0 0', fontSize: '0.86rem', color: 'var(--muted)' }}>
                        {t('services.priceNote')}
                    </p>

                    <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{service.description}</p>

                    <div>
                        <h3 style={{ color: 'var(--primary)', marginBottom: '0.5rem' }}>{t('detail.prepTitle')}</h3>
                        <ul className="detail-highlights">
                            <li><CheckCircle2 size={17} color="#d4a373" /> {t('detail.prep1')}</li>
                            <li><CheckCircle2 size={17} color="#d4a373" /> {t('detail.prep2')}</li>
                            <li><CheckCircle2 size={17} color="#d4a373" /> {t('detail.prep3')}</li>
                        </ul>
                    </div>

                    <div className="hero-actions" style={{ marginTop: '0.75rem' }}>
                        <Link to={`/booking?serviceId=${service._id}`} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Calendar size={18} /> {t('services.bookThisService')}
                        </Link>
                        <Link to="/faq" className="btn-outline-luxury">{t('home.ctaSecondary')}</Link>
                    </div>
                </div>
            </section>
        </main>
    );
};

export default ServiceDetail;
