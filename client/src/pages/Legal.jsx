import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';

const Legal = ({ type = 'privacy' }) => {
    const { t } = useTranslation();
    const isPrivacy = type === 'privacy';
    const prefix = isPrivacy ? 'legal.privacy' : 'legal.terms';
    const sections = isPrivacy ? [1, 2, 3, 4, 5] : [1, 2, 3, 4];

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t(`${prefix}.title`)} | Samy Locks</title>
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{isPrivacy ? 'Law 18-07 · ANPDP' : 'Law 18-05 · E-Commerce'}</span>
                <h1>{t(`${prefix}.title`)}</h1>
                <p>{t(`${prefix}.updated`)}</p>
            </header>

            <article className="legal-card">
                <p>{t(`${prefix}.intro`)}</p>
                {sections.map((num) => (
                    <section key={num}>
                        <h2>{t(`${prefix}.s${num}Title`)}</h2>
                        <p>{t(`${prefix}.s${num}Body`)}</p>
                    </section>
                ))}
            </article>
        </main>
    );
};

export default Legal;
