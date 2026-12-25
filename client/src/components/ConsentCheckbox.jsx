import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

const ConsentCheckbox = ({ checked, onChange, id = 'legal-consent' }) => {
    const { t } = useTranslation();

    return (
        <label htmlFor={id} className="consent-row">
            <input
                id={id}
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                required
            />
            <span>
                {t('legal.consentPrefix')}{' '}
                <Link to="/privacy">{t('footer.privacy')}</Link>{' '}
                {t('legal.consentAnd')}{' '}
                <Link to="/terms">{t('footer.terms')}</Link>.
            </span>
        </label>
    );
};

export default ConsentCheckbox;
