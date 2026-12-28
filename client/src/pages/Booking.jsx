import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { User, Mail, Phone, Calendar, Scissors, MessageSquare, CheckCircle2, AlertCircle } from 'lucide-react';
import DatePicker, { registerLocale } from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { fr, ar } from 'date-fns/locale';
import { Helmet } from 'react-helmet-async';
import api from '../utils/api';
import ConsentCheckbox from '../components/ConsentCheckbox';

registerLocale('fr', fr);
registerLocale('ar', ar);

// Format a local Date object to YYYY-MM-DD without UTC shift
const toLocalDateKey = (date) => {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const Booking = () => {
    const { t, i18n } = useTranslation();
    const location = useLocation();

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        serviceId: '',
        date: null,
        notes: ''
    });
    const [consent, setConsent] = useState(false);
    const [status, setStatus] = useState(''); // '', 'submitting', 'success', 'error'
    const [errorMsg, setErrorMsg] = useState('');
    const [showServices, setShowServices] = useState(false);

    const [services, setServices] = useState([]);
    const [schedule, setSchedule] = useState([]);
    const [bookedDates, setBookedDates] = useState([]);
    const [blockedDates, setBlockedDates] = useState([]);
    const [loading, setLoading] = useState(true);

    const unavailableSet = useMemo(
        () => new Set([...bookedDates, ...blockedDates]),
        [bookedDates, blockedDates]
    );

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [servicesRes, scheduleRes, availRes] = await Promise.allSettled([
                    api.get('/api/services'),
                    api.get('/api/settings/schedule'),
                    api.get('/api/appointments/availability')
                ]);

                if (servicesRes.status === 'fulfilled' && Array.isArray(servicesRes.value.data)) {
                    setServices(servicesRes.value.data);
                    const params = new URLSearchParams(location.search);
                    const serviceIdFromUrl = params.get('serviceId');
                    if (serviceIdFromUrl && servicesRes.value.data.some((s) => s._id === serviceIdFromUrl)) {
                        setFormData((prev) => ({ ...prev, serviceId: serviceIdFromUrl }));
                    }
                }

                if (scheduleRes.status === 'fulfilled' && Array.isArray(scheduleRes.value.data)) {
                    setSchedule(scheduleRes.value.data);
                }

                if (availRes.status === 'fulfilled' && availRes.value.data) {
                    setBookedDates(availRes.value.data.bookedDates || []);
                    setBlockedDates(availRes.value.data.blockedDates || []);
                }
            } catch (err) {
                console.error('Failed to fetch booking data', err);
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, [location.search]);

    // Disable closed weekdays, already-confirmed dates, and owner rest days
    const isDateAvailable = (date) => {
        const key = toLocalDateKey(date);
        if (unavailableSet.has(key)) return false;

        const dayOfWeek = date.getDay();
        const daySetting = schedule.find((s) => s.dayOfWeek === dayOfWeek);
        if (daySetting && !daySetting.isOpen) return false;

        return true;
    };

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');

        if (!formData.serviceId) {
            setStatus('error');
            setErrorMsg(t('booking.selectService'));
            return;
        }
        if (!formData.date) {
            setStatus('error');
            setErrorMsg(t('booking.selectDateOnly'));
            return;
        }

        setStatus('submitting');
        try {
            const payload = {
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                serviceId: formData.serviceId,
                date: toLocalDateKey(formData.date),
                notes: formData.notes
            };
            await api.post('/api/appointments', payload);
            setStatus('success');
            setFormData({
                name: '',
                email: '',
                phone: '',
                serviceId: '',
                date: null,
                notes: ''
            });
            setConsent(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            console.error(err);
            setStatus('error');
            setErrorMsg(err.response?.data?.message || t('booking.error'));
        }
    };

    const canonicalUrl = typeof window !== 'undefined' ? `${window.location.origin}/booking` : '/booking';
    const selectedService = services.find((s) => s._id === formData.serviceId);

    if (loading) {
        return <div className="route-loader"><div className="loader"></div></div>;
    }

    return (
        <main className="page-container container">
            <Helmet>
                <title>{t('metadata.booking.title')}</title>
                <meta name="description" content={t('metadata.booking.description')} />
                <link rel="canonical" href={canonicalUrl} />
            </Helmet>

            <div className="booking-layout">
                <div className="booking-info">
                    <div className="info-content">
                        <h1>{t('booking.title')}</h1>
                        <p className="subtitle">{t('booking.oneClientNote')}</p>

                        <div className="info-details">
                            <div className="detail-item">
                                <h3>{t('booking.expertStylists')}</h3>
                                <p>{t('booking.expertStylistsDesc')}</p>
                            </div>
                            <div className="detail-item">
                                <h3>{t('booking.premiumProducts')}</h3>
                                <p>{t('booking.premiumProductsDesc')}</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="booking-form-container">
                    {status === 'success' ? (
                        <div className="alert success" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                            <CheckCircle2 size={42} color="#86efac" />
                            <h3 style={{ margin: 0 }}>{t('booking.confirmed')}</h3>
                            <p style={{ margin: 0 }}>{t('booking.success')}</p>
                            <button type="button" className="btn-primary" onClick={() => setStatus('')}>
                                {t('booking.bookAnother')}
                            </button>
                        </div>
                    ) : (
                        <form className="booking-form modern-form" onSubmit={handleSubmit}>
                            <h2>{t('booking.formTitle')}</h2>

                            {status === 'error' && errorMsg && (
                                <div
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.6rem',
                                        padding: '0.85rem 1rem',
                                        borderRadius: '10px',
                                        background: 'rgba(248, 113, 113, 0.14)',
                                        border: '1px solid rgba(248, 113, 113, 0.4)',
                                        color: '#fca5a5',
                                        marginBottom: '1rem',
                                        fontSize: '0.9rem'
                                    }}
                                    role="alert"
                                >
                                    <AlertCircle size={18} style={{ flexShrink: 0 }} />
                                    <span>{errorMsg}</span>
                                </div>
                            )}

                            <div className="form-group">
                                <label>{t('booking.name')}</label>
                                <div className="input-with-icon">
                                    <User className="icon" size={20} />
                                    <input
                                        type="text"
                                        name="name"
                                        value={formData.name}
                                        required
                                        onChange={handleChange}
                                        placeholder="Amine Benali"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>{t('booking.email')}</label>
                                <div className="input-with-icon">
                                    <Mail className="icon" size={20} />
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        required
                                        onChange={handleChange}
                                        placeholder="amine@example.com"
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>{t('booking.phoneWhatsapp')}</label>
                                <div className="input-with-icon">
                                    <Phone className="icon" size={20} />
                                    <input
                                        type="tel"
                                        name="phone"
                                        value={formData.phone}
                                        required
                                        onChange={handleChange}
                                        placeholder="0550 12 34 56"
                                    />
                                </div>
                                <small style={{ display: 'block', marginTop: '0.4rem', color: '#86efac', fontSize: '0.8rem', opacity: 0.9 }}>
                                    {t('booking.whatsappHint')}
                                </small>
                            </div>

                            <div className="form-group">
                                <label>{t('booking.service')}</label>
                                <button
                                    type="button"
                                    className="service-trigger-btn"
                                    onClick={() => setShowServices((v) => !v)}
                                >
                                    <Scissors size={20} className="icon" />
                                    <span>
                                        {selectedService ? `${selectedService.name} — ${t('services.startingFrom')} ${selectedService.price} DZD` : t('booking.selectService')}
                                    </span>
                                </button>

                                {showServices && (
                                    <div className="services-selection-grid-container">
                                        <div className="services-selection-grid">
                                            {services.map((s) => (
                                                <div
                                                    key={s._id}
                                                    className={`service-selection-card ${formData.serviceId === s._id ? 'selected' : ''}`}
                                                    onClick={() => {
                                                        setFormData((prev) => ({ ...prev, serviceId: s._id }));
                                                        setShowServices(false);
                                                    }}
                                                >
                                                    <strong>{s.name}</strong>
                                                    <span className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--primary)' }}>
                                                        {t('services.startingFrom')} {s.price} DZD
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="form-group">
                                <label>{t('booking.selectDateOnly')}</label>
                                <div className="input-with-icon" style={{ display: 'flex', alignItems: 'center' }}>
                                    <Calendar className="icon" size={20} style={{ zIndex: 2 }} />
                                    <DatePicker
                                        selected={formData.date}
                                        onChange={(date) => setFormData((prev) => ({ ...prev, date }))}
                                        minDate={new Date()}
                                        filterDate={isDateAvailable}
                                        locale={i18n.language}
                                        dateFormat="dd/MM/yyyy"
                                        placeholderText={t('booking.selectDateOnly')}
                                        className="adm-date-input"
                                        wrapperClassName="booking-date-wrapper"
                                        required
                                    />
                                </div>
                                <small style={{ display: 'block', marginTop: '0.45rem', color: 'var(--muted)', fontSize: '0.8rem' }}>
                                    {t('booking.unavailableHint')}
                                </small>
                            </div>

                            <div className="form-group">
                                <label>{t('booking.notes')}</label>
                                <div className="input-with-icon textarea-container">
                                    <MessageSquare className="icon" size={20} />
                                    <textarea
                                        name="notes"
                                        rows="3"
                                        value={formData.notes}
                                        onChange={handleChange}
                                        placeholder={t('booking.notesPlaceholder')}
                                    />
                                </div>
                            </div>

                            <ConsentCheckbox checked={consent} onChange={setConsent} id="booking-consent" />

                            <button type="submit" className="btn-primary btn-block" disabled={status === 'submitting'}>
                                {status === 'submitting' ? t('checkout.processing') : t('booking.submit')}
                            </button>
                        </form>
                    )}
                </div>
            </div>
        </main>
    );
};

export default Booking;
