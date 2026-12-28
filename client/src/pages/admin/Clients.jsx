import React, { useEffect, useMemo, useState } from 'react';
import {
    Search,
    Users,
    Calendar,
    ShoppingBag,
    BellRing,
    MessageCircle,
    Send,
    X,
    Check
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const normalizeForWhatsApp = (rawPhone) => {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) return '';
    if (digits.startsWith('213')) return digits;
    if (digits.startsWith('0')) return `213${digits.slice(1)}`;
    return digits;
};

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const AdminClients = () => {
    const [appointments, setAppointments] = useState([]);
    const [orders, setOrders] = useState([]);
    const [remindersMap, setRemindersMap] = useState({});
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState('all'); // 'all' | 'due'
    const [loading, setLoading] = useState(true);

    // WhatsApp composer modal
    const [selectedClient, setSelectedClient] = useState(null);
    const [waMessage, setWaMessage] = useState('');
    const [savingKey, setSavingKey] = useState(null);

    useEffect(() => {
        const fetchClientSources = async () => {
            try {
                const [apptsRes, ordersRes, remRes] = await Promise.allSettled([
                    api.get('/api/appointments'),
                    api.get('/api/orders'),
                    api.get('/api/clients/reminders')
                ]);
                setAppointments(apptsRes.status === 'fulfilled' && Array.isArray(apptsRes.value.data) ? apptsRes.value.data : []);
                setOrders(ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value.data) ? ordersRes.value.data : []);

                if (remRes.status === 'fulfilled' && Array.isArray(remRes.value.data)) {
                    const map = {};
                    remRes.value.data.forEach((r) => {
                        map[r.phoneKey] = r;
                    });
                    setRemindersMap(map);
                }
            } catch (err) {
                console.error(err);
                toast.error('Failed to load client records');
            } finally {
                setLoading(false);
            }
        };
        fetchClientSources();
    }, []);

    const clients = useMemo(() => {
        const map = new Map();
        const getKey = (phone, fallback) => {
            const digits = String(phone || '').replace(/\D/g, '');
            return digits.length >= 8 ? digits.slice(-9) : (fallback || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        };

        appointments.forEach((appt) => {
            const name = appt.guest?.name || appt.user?.username || 'Guest';
            const phone = appt.guest?.phone || '—';
            const email = appt.guest?.email || '';
            const key = getKey(phone, email || name);
            if (!key) return;

            const existing = map.get(key) || {
                key,
                name,
                phone,
                email,
                appointments: 0,
                orders: 0,
                totalSpent: 0,
                lastVisit: null,
                lastSeen: appt.date || appt.createdAt
            };
            existing.appointments += 1;
            if (appt.status === 'confirmed' || appt.status === 'completed') {
                existing.totalSpent += Number(appt.service?.price) || 0;
                const vTime = new Date(appt.date).getTime();
                if (!existing.lastVisit || vTime > new Date(existing.lastVisit).getTime()) {
                    existing.lastVisit = appt.date;
                }
            }
            const dt = new Date(appt.date || appt.createdAt).getTime();
            if (dt > new Date(existing.lastSeen || 0).getTime()) existing.lastSeen = appt.date || appt.createdAt;
            map.set(key, existing);
        });

        orders.forEach((order) => {
            const name = order.customerName || 'Customer';
            const phone = order.phone || '—';
            const key = getKey(phone, name);
            if (!key) return;

            const existing = map.get(key) || {
                key,
                name,
                phone,
                email: '',
                appointments: 0,
                orders: 0,
                totalSpent: 0,
                lastVisit: null,
                lastSeen: order.createdAt
            };
            existing.orders += 1;
            if (order.status !== 'cancelled') existing.totalSpent += Number(order.totalAmount) || 0;
            const dt = new Date(order.createdAt).getTime();
            if (dt > new Date(existing.lastSeen || 0).getTime()) existing.lastSeen = order.createdAt;
            map.set(key, existing);
        });

        const now = Date.now();
        return Array.from(map.values())
            .map((c) => {
                const pref = remindersMap[c.key];
                const reminderDays = pref?.reminderDays ?? 30;
                const lastRemindedAt = pref?.lastRemindedAt || null;

                let isDue = false;
                let daysLeft = null;
                const referenceDate = c.lastVisit || null;

                if (referenceDate) {
                    const nextDueTime = new Date(referenceDate).getTime() + reminderDays * MS_PER_DAY;
                    daysLeft = Math.ceil((nextDueTime - now) / MS_PER_DAY);
                    const remindedRecently = lastRemindedAt && new Date(lastRemindedAt).getTime() > new Date(referenceDate).getTime();
                    isDue = daysLeft <= 0 && !remindedRecently;
                }

                return {
                    ...c,
                    reminderDays,
                    lastRemindedAt,
                    isDue,
                    daysLeft
                };
            })
            .sort((a, b) => {
                if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
                return b.totalSpent - a.totalSpent;
            });
    }, [appointments, orders, remindersMap]);

    const handleReminderDaysChange = async (clientKey, rawValue) => {
        const days = parseInt(rawValue, 10);
        if (Number.isNaN(days) || days < 1 || days > 365) {
            toast.error('Enter a number between 1 and 365 days');
            return;
        }
        setSavingKey(clientKey);
        try {
            const res = await api.put(`/api/clients/${encodeURIComponent(clientKey)}/reminder`, {
                reminderDays: days
            });
            setRemindersMap((prev) => ({ ...prev, [clientKey]: res.data }));
            toast.success(`Reminder interval updated to ${days} days`);
        } catch (err) {
            console.error(err);
            toast.error('Failed to save reminder interval');
        } finally {
            setSavingKey(null);
        }
    };

    const openWhatsAppModal = (client) => {
        setSelectedClient(client);
        setWaMessage(
            `Salam ${client.name}, ça fait environ ${client.reminderDays} jours depuis votre dernière séance chez Samy Locks ! Il est temps de faire le suivi de vos locs. Répondez-nous si vous souhaitez réserver un nouveau créneau.`
        );
    };

    const handleSendWhatsApp = async () => {
        if (!selectedClient) return;
        const waPhone = normalizeForWhatsApp(selectedClient.phone);
        if (!waPhone) {
            toast.error('Client has no valid phone number');
            return;
        }
        const url = `https://wa.me/${waPhone}?text=${encodeURIComponent(waMessage)}`;
        window.open(url, '_blank', 'noopener,noreferrer');

        try {
            const res = await api.put(`/api/clients/${encodeURIComponent(selectedClient.key)}/reminder`, {
                markReminded: true
            });
            setRemindersMap((prev) => ({ ...prev, [selectedClient.key]: res.data }));
            toast.success('WhatsApp opened & reminder logged');
        } catch (err) {
            console.error(err);
        }
        setSelectedClient(null);
    };

    const dueCount = clients.filter((c) => c.isDue).length;
    const repeatClients = clients.filter((c) => c.appointments + c.orders > 1).length;

    const filtered = clients.filter((c) => {
        if (filter === 'due' && !c.isDue) return false;
        const q = search.toLowerCase();
        return (
            c.name.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        );
    });

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">CRM & WhatsApp Follow-Up</span>
                    <h1 className="adm-title">Clients</h1>
                    <p className="adm-subtitle">Track spend, adjust reminder intervals per client (default 30 days), and send WhatsApp messages.</p>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Users size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Total Clients</span>
                        <strong className="adm-kpi-value tabular-nums">{clients.length}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon warn"><BellRing size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Due for Follow-Up</span>
                        <strong className="adm-kpi-value tabular-nums">{dueCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon ok"><Calendar size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Repeat Clients</span>
                        <strong className="adm-kpi-value tabular-nums">{repeatClients}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><ShoppingBag size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Total Orders</span>
                        <strong className="adm-kpi-value tabular-nums">{orders.length}</strong>
                    </div>
                </div>
            </section>

            <div className="adm-toolbar">
                <div className="adm-search">
                    <Search size={17} color="#d4a373" />
                    <input
                        type="text"
                        placeholder="Search by name, phone, or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="adm-tabs">
                    <button
                        type="button"
                        className={`adm-tab ${filter === 'all' ? 'active' : ''}`}
                        onClick={() => setFilter('all')}
                    >
                        All ({clients.length})
                    </button>
                    <button
                        type="button"
                        className={`adm-tab ${filter === 'due' ? 'active' : ''}`}
                        onClick={() => setFilter('due')}
                    >
                        Due for Follow-Up ({dueCount})
                    </button>
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="adm-empty">
                    <Users size={36} color="#d4a373" />
                    <h3>{filter === 'due' ? 'No clients due right now' : 'No clients yet'}</h3>
                    <p>{filter === 'due' ? 'Everyone is within their maintenance reminder window.' : 'Clients appear automatically once they book or place an order.'}</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Client</th>
                                <th>Phone</th>
                                <th>Last Visit</th>
                                <th>Reminder</th>
                                <th>Follow-Up</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((client) => (
                                <tr key={client.key}>
                                    <td data-label="Client">
                                        <div className="adm-user-row">
                                            <span className="adm-avatar">{client.name.charAt(0).toUpperCase()}</span>
                                            <div className="adm-cell-stack">
                                                <strong>{client.name}</strong>
                                                <span className="tabular-nums">
                                                    {client.appointments} bk · {client.orders} ord · {client.totalSpent.toFixed(0)} DZD
                                                </span>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Phone" className="tabular-nums">{client.phone}</td>
                                    <td data-label="Last Visit" className="tabular-nums">
                                        {client.lastVisit ? new Date(client.lastVisit).toLocaleDateString() : '—'}
                                    </td>
                                    <td data-label="Reminder">
                                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                                            <input
                                                type="number"
                                                min="1"
                                                max="365"
                                                defaultValue={client.reminderDays}
                                                key={`${client.key}-${client.reminderDays}`}
                                                onBlur={(e) => {
                                                    const next = parseInt(e.target.value, 10);
                                                    if (next !== client.reminderDays) {
                                                        handleReminderDaysChange(client.key, e.target.value);
                                                    }
                                                }}
                                                disabled={savingKey === client.key}
                                                className="tabular-nums"
                                                style={{
                                                    width: '56px',
                                                    padding: '0.35rem 0.45rem',
                                                    borderRadius: '8px',
                                                    border: '1px solid rgba(255,255,255,0.14)',
                                                    background: '#141414',
                                                    color: 'var(--light)',
                                                    textAlign: 'center',
                                                    fontSize: '0.85rem'
                                                }}
                                                aria-label="Reminder days"
                                            />
                                            <span style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>days</span>
                                        </div>
                                    </td>
                                    <td data-label="Follow-Up">
                                        {client.isDue ? (
                                            <span className="adm-pill">Due now</span>
                                        ) : client.lastVisit && client.daysLeft !== null ? (
                                            <span className="adm-pill ok tabular-nums">
                                                {client.daysLeft > 0 ? `In ${client.daysLeft}d` : 'Reminded'}
                                            </span>
                                        ) : (
                                            <span className="adm-tag">No visit</span>
                                        )}
                                    </td>
                                    <td data-label="Actions">
                                        <button
                                            type="button"
                                            className="adm-btn-ghost"
                                            style={{ padding: '0.45rem 0.8rem', fontSize: '0.8rem', borderColor: 'rgba(74, 222, 128, 0.4)', color: '#86efac' }}
                                            onClick={() => openWhatsAppModal(client)}
                                        >
                                            <MessageCircle size={15} />
                                            <span>WhatsApp</span>
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {/* WhatsApp Composer Modal */}
            {selectedClient && (
                <div className="adm-modal-overlay" onClick={() => setSelectedClient(null)}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <div>
                                <h3>Message {selectedClient.name}</h3>
                                <span className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                                    WhatsApp: {selectedClient.phone}
                                </span>
                            </div>
                            <button type="button" className="adm-icon-btn" onClick={() => setSelectedClient(null)}>
                                <X size={18} />
                            </button>
                        </div>

                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.9rem' }}>
                            <button
                                type="button"
                                className="adm-tab"
                                onClick={() =>
                                    setWaMessage(
                                        `Salam ${selectedClient.name}, ça fait environ ${selectedClient.reminderDays} jours depuis votre dernière séance chez Samy Locks ! Il est temps de faire le suivi de vos locs. Répondez-nous si vous souhaitez réserver.`
                                    )
                                }
                            >
                                Follow-up reminder
                            </button>
                            <button
                                type="button"
                                className="adm-tab"
                                onClick={() =>
                                    setWaMessage(
                                        `Salam ${selectedClient.name}, votre rendez-vous chez Samy Locks est confirmé. À très bientôt au studio !`
                                    )
                                }
                            >
                                Booking confirmation
                            </button>
                            <button
                                type="button"
                                className="adm-tab"
                                onClick={() =>
                                    setWaMessage(`Salam ${selectedClient.name}, `)
                                }
                            >
                                Custom notice
                            </button>
                        </div>

                        <div className="adm-field">
                            <label>Message Preview</label>
                            <textarea
                                rows="5"
                                value={waMessage}
                                onChange={(e) => setWaMessage(e.target.value)}
                                placeholder="Write your WhatsApp message..."
                            />
                        </div>

                        <div className="adm-modal-foot">
                            <button type="button" className="adm-btn-ghost" onClick={() => setSelectedClient(null)}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                className="adm-btn-primary"
                                style={{ background: '#22c55e', borderColor: '#22c55e', color: '#0b1910' }}
                                onClick={handleSendWhatsApp}
                                disabled={!waMessage.trim()}
                            >
                                <Send size={15} />
                                <span>Open WhatsApp</span>
                            </button>
                        </div>
                        <p style={{ margin: '0.75rem 0 0', fontSize: '0.76rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            <Check size={13} color="#86efac" /> Opens WhatsApp pre-filled and logs the reminder in Audit Logs.
                        </p>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminClients;
