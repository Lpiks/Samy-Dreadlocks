import React, { useEffect, useMemo, useState } from 'react';
import { Search, Users, Calendar, ShoppingBag, TrendingUp } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const AdminClients = () => {
    const [appointments, setAppointments] = useState([]);
    const [orders, setOrders] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchClientSources = async () => {
            try {
                const [apptsRes, ordersRes] = await Promise.allSettled([
                    api.get('/api/appointments'),
                    api.get('/api/orders')
                ]);
                setAppointments(apptsRes.status === 'fulfilled' && Array.isArray(apptsRes.value.data) ? apptsRes.value.data : []);
                setOrders(ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value.data) ? ordersRes.value.data : []);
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
            return digits.length >= 8 ? digits.slice(-9) : (fallback || '').toLowerCase();
        };

        appointments.forEach((appt) => {
            const name = appt.guest?.name || appt.user?.username || 'Guest';
            const phone = appt.guest?.phone || '—';
            const email = appt.guest?.email || '';
            const key = getKey(phone, email || name);
            if (!key) return;

            const existing = map.get(key) || {
                key, name, phone, email, appointments: 0, orders: 0, totalSpent: 0,
                lastSeen: appt.date || appt.createdAt
            };
            existing.appointments += 1;
            if (appt.service?.price && appt.status === 'confirmed') {
                existing.totalSpent += Number(appt.service.price) || 0;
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
                key, name, phone, email: '', appointments: 0, orders: 0, totalSpent: 0,
                lastSeen: order.createdAt
            };
            existing.orders += 1;
            if (order.status !== 'cancelled') existing.totalSpent += Number(order.totalAmount) || 0;
            const dt = new Date(order.createdAt).getTime();
            if (dt > new Date(existing.lastSeen || 0).getTime()) existing.lastSeen = order.createdAt;
            map.set(key, existing);
        });

        return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
    }, [appointments, orders]);

    const filtered = clients.filter((c) => {
        const q = search.toLowerCase();
        return (
            c.name.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q)
        );
    });

    const totalRevenue = clients.reduce((sum, c) => sum + c.totalSpent, 0);
    const repeatClients = clients.filter((c) => (c.appointments + c.orders) > 1).length;

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">CRM Directory</span>
                    <h1 className="adm-title">Clients</h1>
                    <p className="adm-subtitle">Unified view of bookings, orders, and lifetime spend per customer.</p>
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
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><TrendingUp size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Est. Revenue</span>
                        <strong className="adm-kpi-value tabular-nums">{totalRevenue.toFixed(0)} DZD</strong>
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
            </div>

            {filtered.length === 0 ? (
                <div className="adm-empty">
                    <Users size={36} color="#d4a373" />
                    <h3>No clients yet</h3>
                    <p>Clients appear here automatically once they book or place an order.</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Client</th>
                                <th>Phone</th>
                                <th>Bookings</th>
                                <th>Orders</th>
                                <th>Total Spent</th>
                                <th>Last Activity</th>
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
                                                <span>{client.email || 'Guest profile'}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Phone" className="tabular-nums">{client.phone}</td>
                                    <td data-label="Bookings" className="tabular-nums">{client.appointments}</td>
                                    <td data-label="Orders" className="tabular-nums">{client.orders}</td>
                                    <td data-label="Total Spent" className="adm-price tabular-nums">{client.totalSpent.toFixed(2)} DZD</td>
                                    <td data-label="Last Activity" className="tabular-nums">
                                        {client.lastSeen ? new Date(client.lastSeen).toLocaleDateString() : '—'}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default AdminClients;
