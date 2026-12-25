import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShieldCheck } from 'lucide-react';

const STORAGE_KEY = 'samylocks_cookie_notice_accepted';

const CookieBanner = () => {
    const { t } = useTranslation();
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        try {
            if (!localStorage.getItem(STORAGE_KEY)) {
                setVisible(true);
            }
        } catch (_) {
            // Ignore storage errors in restricted environments
        }
    }, []);

    const handleAccept = () => {
        try {
            localStorage.setItem(STORAGE_KEY, new Date().toISOString());
        } catch (_) {
            // Ignore
        }
        setVisible(false);
    };

    if (!visible) return null;

    return (
        <aside className="cookie-banner" role="dialog" aria-label="Cookie and storage notice">
            <div className="cookie-banner-text">
                <ShieldCheck size={18} color="#d4a373" style={{ flexShrink: 0 }} />
                <span>
                    {t('legal.cookieNotice')}{' '}
                    <Link to="/privacy">{t('footer.privacy')}</Link>.
                </span>
            </div>
            <button type="button" className="cookie-banner-btn" onClick={handleAccept}>
                {t('legal.cookieAccept')}
            </button>
        </aside>
    );
};

export default CookieBanner;
