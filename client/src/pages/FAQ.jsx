import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { ChevronDown, ChevronUp } from 'lucide-react';

const FAQ = () => {
    const { t } = useTranslation();
    const [openIndex, setOpenIndex] = useState(0);

    const faqKeys = [1, 2, 3, 4, 5, 6];

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('faq.metaTitle')}</title>
                <meta name="description" content={t('faq.metaDesc')} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('faq.eyebrow')}</span>
                <h1>{t('faq.title')}</h1>
                <p>{t('faq.subtitle')}</p>
            </header>

            <section className="faq-list">
                {faqKeys.map((num, idx) => {
                    const isOpen = openIndex === idx;
                    return (
                        <div key={num} className={`faq-item ${isOpen ? 'open' : ''}`}>
                            <button
                                type="button"
                                className="faq-question"
                                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                                aria-expanded={isOpen}
                            >
                                <span>{t(`faq.q${num}`)}</span>
                                {isOpen ? <ChevronUp size={20} color="#d4a373" /> : <ChevronDown size={20} color="#d4a373" />}
                            </button>
                            {isOpen && (
                                <div className="faq-answer">{t(`faq.a${num}`)}</div>
                            )}
                        </div>
                    );
                })}
            </section>

            <section className="cta-banner" style={{ marginTop: '3.5rem' }}>
                <h2>{t('faq.stillQuestions')}</h2>
                <p>{t('faq.stillQuestionsDesc')}</p>
                <div className="hero-actions" style={{ justifyContent: 'center', marginTop: 0 }}>
                    <Link to="/contact" className="btn-primary">{t('navbar.contact')}</Link>
                    <Link to="/booking" className="btn-outline-luxury">{t('navbar.bookBtn')}</Link>
                </div>
            </section>
        </main>
    );
};

export default FAQ;
