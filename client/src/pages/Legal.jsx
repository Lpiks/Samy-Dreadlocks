import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';

const Legal = ({ type = 'privacy' }) => {
    const { t } = useTranslation();
    const isPrivacy = type === 'privacy';
    const prefix = isPrivacy ? 'legal.privacy' : 'legal.terms';

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t(`${prefix}.title`)} | Samy Locks</title>
            </Helmet>

            <header className="page-header">
                <h1>{t(`${prefix}.title`)}</h1>
                <p>{t(`${prefix}.updated`)}</p>
            </header>

            <article className="legal-card">
                <p>{t(`${prefix}.intro`)}</p>
                <h2>{t(`${prefix}.s1Title`)}</h2>
                <p>{t(`${prefix}.s1Body`)}</p>
                <h2>{t(`${prefix}.s2Title`)}</h2>
                <p>{t(`${prefix}.s2Body`)}</p>
                <h2>{t(`${prefix}.s3Title`)}</h2>
                <p>{t(`${prefix}.s3Body`)}</p>
            </article>
        </main>
    );
};

export default Legal;
