import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { Search, Calendar, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const Track = () => {
    const { t } = useTranslation();
    const [phone, setPhone] = useState('');
    const [loading, setLoading] = useState(false);
    const [searched, setSearched] = useState(false);
    const [orders, setOrders] = useState([]);
    const [appointments, setAppointments] = useState([]);

    const handleSearch = async (e) => {
        e.preventDefault();
        const digits = phone.replace(/\D/g, '');
        if (digits.length < 8) {
            toast.error(t('track.invalidPhone'));
            return;
        }

        setLoading(true);
        setSearched(true);
        try {
            const [ordersRes, apptsRes] = await Promise.allSettled([
                api.get(`/api/orders/track?phone=${encodeURIComponent(phone)}`),
                api.get(`/api/appointments/track?phone=${encodeURIComponent(phone)}`)
            ]);

            setOrders(ordersRes.status === 'fulfilled' ? ordersRes.value.data : []);
            setAppointments(apptsRes.status === 'fulfilled' ? apptsRes.value.data : []);
        } catch (err) {
            console.error(err);
            toast.error(t('track.lookupError'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('track.metaTitle')}</title>
                <meta name="description" content={t('track.metaDesc')} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('track.eyebrow')}</span>
                <h1>{t('track.title')}</h1>
                <p>{t('track.subtitle')}</p>
            </header>

            <section className="track-card">
                <form className="track-form" onSubmit={handleSearch}>
                    <input
                        type="tel"
                        placeholder={t('track.placeholder')}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        aria-label={t('track.placeholder')}
                        required
                    />
                    <button type="submit" className="btn-primary" disabled={loading} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
                        <Search size={18} /> {loading ? t('checkout.processing') : t('track.searchBtn')}
                    </button>
                </form>

                {searched && !loading && (
                    <div style={{ display: 'grid', gap: '1.75rem', marginTop: '1.5rem' }}>
                        <div>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '0.85rem' }}>
                                <Calendar size={19} /> {t('track.appointmentsHeading')} ({appointments.length})
                            </h3>
                            {appointments.length === 0 ? (
                                <p style={{ color: 'var(--muted)' }}>{t('track.noAppointments')}</p>
                            ) : (
                                appointments.map((appt) => (
                                    <div key={appt._id} className="track-result-item">
                                        <div>
                                            <strong style={{ color: 'var(--light)' }}>{appt.service?.name || 'Service'}</strong>
                                            <div className="tabular-nums" style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                                                {new Date(appt.date).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <span className={`status-pill ${appt.status}`}>{appt.status}</span>
                                    </div>
                                ))
                            )}
                        </div>

                        <div>
                            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--primary)', marginBottom: '0.85rem' }}>
                                <Package size={19} /> {t('track.ordersHeading')} ({orders.length})
                            </h3>
                            {orders.length === 0 ? (
                                <p style={{ color: 'var(--muted)' }}>{t('track.noOrders')}</p>
                            ) : (
                                orders.map((order) => (
                                    <div key={order._id} className="track-result-item">
                                        <div>
                                            <strong className="tabular-nums" style={{ color: 'var(--light)' }}>
                                                #{order._id.slice(-6).toUpperCase()} — {Number(order.totalAmount).toFixed(2)} DZD
                                            </strong>
                                            <div style={{ fontSize: '0.86rem', color: 'var(--muted)', marginTop: '0.2rem' }}>
                                                {order.items?.length || 0} {t('track.items')} · {new Date(order.createdAt).toLocaleDateString()}
                                            </div>
                                        </div>
                                        <span className={`status-pill ${order.status}`}>{order.status}</span>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </section>
        </main>
    );
};

export default Track;
