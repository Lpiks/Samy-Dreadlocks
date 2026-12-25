import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { X } from 'lucide-react';
import api from '../utils/api';

import gallery1 from '../assets/gallery-1.png';
import gallery2 from '../assets/gallery-2.png';
import gallery3 from '../assets/gallery-3.png';
import gallery4 from '../assets/gallery-4.png';
import gallery5 from '../assets/gallery-5.png';
import gallery6 from '../assets/gallery-6.png';

const demoImages = [
    { imageUrl: gallery1, alt: 'Intricate Cornrows & Dreads' },
    { imageUrl: gallery2, alt: 'Dyed Dreadlocks Styled' },
    { imageUrl: gallery3, alt: 'Long Flowing Locs' },
    { imageUrl: gallery4, alt: 'Elegant High Bun' },
    { imageUrl: gallery5, alt: 'Fresh Starter Locs' },
    { imageUrl: gallery6, alt: 'Artistic Dreadlocks Motion' }
];

const Gallery = () => {
    const { t } = useTranslation();
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [lightboxImg, setLightboxImg] = useState(null);

    useEffect(() => {
        const fetchImages = async () => {
            try {
                const res = await api.get('/api/gallery');
                if (Array.isArray(res.data) && res.data.length > 0) {
                    setImages(res.data);
                } else {
                    setImages(demoImages);
                }
            } catch (err) {
                console.error('Failed to fetch gallery', err);
                setImages(demoImages);
            } finally {
                setLoading(false);
            }
        };
        fetchImages();
    }, []);

    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape') setLightboxImg(null);
        };
        if (lightboxImg) window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [lightboxImg]);

    const canonicalUrl = typeof window !== 'undefined' ? `${window.location.origin}/gallery` : '/gallery';

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('metadata.gallery.title')}</title>
                <meta name="description" content={t('metadata.gallery.description')} />
                <link rel="canonical" href={canonicalUrl} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('home.galleryEyebrow')}</span>
                <h1>{t('gallery.title')}</h1>
                <p>{t('gallery.subtitle')}</p>
            </header>

            {loading ? (
                <div className="route-loader"><div className="loader"></div></div>
            ) : (
                <div className="gallery-preview-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1.15rem' }}>
                    {images.map((img, index) => {
                        const src = img.imageUrl || img.src;
                        const alt = img.alt || t('gallery.itemAlt');
                        return (
                            <button
                                key={img._id || index}
                                type="button"
                                className="gallery-card-btn"
                                onClick={() => setLightboxImg({ src, alt })}
                                aria-label={alt}
                            >
                                <img src={src} alt={alt} loading="lazy" />
                            </button>
                        );
                    })}
                </div>
            )}

            {lightboxImg && (
                <div className="client-lightbox" onClick={() => setLightboxImg(null)}>
                    <button
                        type="button"
                        className="client-lightbox-close"
                        onClick={() => setLightboxImg(null)}
                        aria-label="Close preview"
                    >
                        <X size={20} />
                    </button>
                    <img
                        src={lightboxImg.src}
                        alt={lightboxImg.alt}
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}
        </main>
    );
};

export default Gallery;
