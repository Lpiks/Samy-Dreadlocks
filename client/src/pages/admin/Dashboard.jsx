import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    Calendar,
    ShoppingBag,
    Users,
    Package,
    List,
    MessageSquare,
    Image as ImageIcon,
    Tag,
    Clock,
    ShieldCheck,
    TrendingUp,
    ExternalLink,
    RefreshCw,
    ArrowUpRight
} from 'lucide-react';
import api from '../../utils/api';
import './Dashboard.css';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const ADMIN_PATH = import.meta.env.VITE_ADMIN_PATH;

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [data, setData] = useState({
        appointments: [],
        orders: [],
        products: [],
        services: [],
        pendingMessages: 0,
        reminders: []
    });

    const fetchDashboard = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        try {
            const [apptRes, orderRes, prodRes, svcRes, msgRes, remRes] = await Promise.allSettled([
                api.get('/api/appointments'),
                api.get('/api/orders'),
                api.get('/api/products'),
                api.get('/api/services'),
                api.get('/api/messages/pending-count'),
                api.get('/api/clients/reminders')
            ]);

            setData({
                appointments: apptRes.status === 'fulfilled' && Array.isArray(apptRes.value.data) ? apptRes.value.data : [],
                orders: orderRes.status === 'fulfilled' && Array.isArray(orderRes.value.data) ? orderRes.value.data : [],
                products: prodRes.status === 'fulfilled' && Array.isArray(prodRes.value.data) ? prodRes.value.data : [],
                services: svcRes.status === 'fulfilled' && Array.isArray(svcRes.value.data) ? svcRes.value.data : [],
                pendingMessages: msgRes.status === 'fulfilled' ? (msgRes.value.data?.count || 0) : 0,
                reminders: remRes.status === 'fulfilled' && Array.isArray(remRes.value.data) ? remRes.value.data : []
            });
        } catch (error) {
            console.error('Error loading dashboard:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboard();
    }, [fetchDashboard]);

    // Derived KPIs
    const pendingAppointments = data.appointments.filter((a) => a.status === 'pending').length;
    const confirmedAppointments = data.appointments.filter((a) => a.status === 'confirmed').length;
    const pendingOrders = data.orders.filter((o) => o.status === 'pending').length;
    const outOfStockProducts = data.products.filter((p) => !p.inStock).length;

    const orderRevenue = data.orders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    const bookingRevenue = data.appointments
        .filter((a) => a.status === 'confirmed' && a.service?.price)
        .reduce((sum, a) => sum + (Number(a.service.price) || 0), 0);

    const totalRevenue = orderRevenue + bookingRevenue;

    // Unique clients by normalized phone + due follow-ups
    const uniqueClients = new Set();
    const lastVisitByKey = new Map();
    const addPhone = (p, fallback) => {
        const digits = String(p || '').replace(/\D/g, '');
        if (digits.length >= 8) {
            const k = digits.slice(-9);
            uniqueClients.add(k);
            return k;
        }
        if (fallback) {
            const k = String(fallback).toLowerCase().replace(/[^a-z0-9]/g, '');
            uniqueClients.add(k);
            return k;
        }
        return null;
    };
    data.appointments.forEach((a) => {
        const k = addPhone(a.guest?.phone, a.guest?.email || a.guest?.name);
        if (k && (a.status === 'confirmed' || a.status === 'completed')) {
            const t = new Date(a.date).getTime();
            if (!lastVisitByKey.has(k) || t > lastVisitByKey.get(k)) lastVisitByKey.set(k, t);
        }
    });
    data.orders.forEach((o) => addPhone(o.phone, o.customerName));

    const remMap = new Map(data.reminders.map((r) => [r.phoneKey, r]));
    const nowMs = Date.now();
    let dueFollowUps = 0;
    lastVisitByKey.forEach((visitMs, key) => {
        const pref = remMap.get(key);
        const interval = (pref?.reminderDays ?? 30) * 24 * 60 * 60 * 1000;
        const remindedAfter = pref?.lastRemindedAt && new Date(pref.lastRemindedAt).getTime() > visitMs;
        if (nowMs >= visitMs + interval && !remindedAfter) dueFollowUps += 1;
    });

    // Order status counts for visual bar
    const orderStatuses = [
        { key: 'pending', label: 'Pending', color: '#f59e0b' },
        { key: 'confirmed', label: 'Confirmed', color: '#38bdf8' },
        { key: 'shipped', label: 'Shipped', color: '#a78bfa' },
        { key: 'delivered', label: 'Delivered', color: '#4ade80' },
        { key: 'cancelled', label: 'Cancelled', color: '#f87171' }
    ].map((s) => ({
        ...s,
        count: data.orders.filter((o) => o.status === s.key).length
    }));
    const totalOrderCount = Math.max(1, data.orders.length);

    const recentAppointments = [...data.appointments]
        .sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))
        .slice(0, 5);

    const recentOrders = [...data.orders]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 5);

    const quickModules = [
        { title: 'Appointments', desc: 'Approve & schedule bookings', path: `${ADMIN_PATH}/appointments`, icon: Calendar, badge: pendingAppointments || null },
        { title: 'Orders', desc: 'Track & update deliveries', path: `${ADMIN_PATH}/orders`, icon: ShoppingBag, badge: pendingOrders || null },
        { title: 'Clients', desc: 'Reminders & WhatsApp chat', path: `${ADMIN_PATH}/clients`, icon: Users, badge: dueFollowUps ? `${dueFollowUps} due` : null },
        { title: 'Products', desc: 'Inventory & pricing', path: `${ADMIN_PATH}/products`, icon: Package, badge: outOfStockProducts ? `${outOfStockProducts} out` : null },
        { title: 'Services', desc: 'Catalog & durations', path: `${ADMIN_PATH}/services`, icon: List, badge: null },
        { title: 'Categories', desc: 'Organize shop filters', path: `${ADMIN_PATH}/categories`, icon: Tag, badge: null },
        { title: 'Gallery', desc: 'Upload studio portfolio', path: `${ADMIN_PATH}/gallery`, icon: ImageIcon, badge: null },
        { title: 'Messages', desc: 'Client inquiries', path: `${ADMIN_PATH}/messages`, icon: MessageSquare, badge: data.pendingMessages || null },
        { title: 'Schedule', desc: 'Opening hours & days', path: `${ADMIN_PATH}/settings`, icon: Clock, badge: null },
        { title: 'Audit Logs', desc: 'Security & Law 18-07 trail', path: `${ADMIN_PATH}/logs`, icon: ShieldCheck, badge: null }
    ];

    const todayLabel = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });

    if (loading) {
        return (
            <div className="dash-loading">
                <div className="loader"></div>
            </div>
        );
    }

    return (
        <div className="dash-shell container">
            {/* Header */}
            <header className="dash-header">
                <div>
                    <span className="dash-eyebrow">Samy Locks · Command Center</span>
                    <h1 className="dash-title">Admin Dashboard</h1>
                    <p className="dash-subtitle">{todayLabel}</p>
                </div>
                <div className="dash-header-actions">
                    <button
                        type="button"
                        className="dash-btn-ghost"
                        onClick={() => fetchDashboard(true)}
                        disabled={refreshing}
                    >
                        <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
                        <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                    <Link to="/" className="dash-btn-primary">
                        <span>Live Site</span>
                        <ExternalLink size={16} />
                    </Link>
                </div>
            </header>

            {/* KPI Grid */}
            <section className="dash-kpi-grid">
                <div className="dash-kpi-card dash-kpi-highlight">
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Est. Revenue</span>
                        <span className="dash-kpi-icon"><TrendingUp size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">
                        {totalRevenue.toLocaleString()} <small>DZD</small>
                    </strong>
                    <span className="dash-kpi-meta tabular-nums">
                        Orders {orderRevenue.toLocaleString()} · Bookings {bookingRevenue.toLocaleString()}
                    </span>
                </div>

                <div className="dash-kpi-card" onClick={() => navigate(`${ADMIN_PATH}/appointments`)} role="button" tabIndex={0}>
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Appointments</span>
                        <span className="dash-kpi-icon"><Calendar size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">{data.appointments.length}</strong>
                    <span className={`dash-kpi-meta tabular-nums ${pendingAppointments > 0 ? 'warn' : ''}`}>
                        {pendingAppointments} pending · {confirmedAppointments} confirmed
                    </span>
                </div>

                <div className="dash-kpi-card" onClick={() => navigate(`${ADMIN_PATH}/orders`)} role="button" tabIndex={0}>
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Orders</span>
                        <span className="dash-kpi-icon"><ShoppingBag size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">{data.orders.length}</strong>
                    <span className={`dash-kpi-meta tabular-nums ${pendingOrders > 0 ? 'warn' : ''}`}>
                        {pendingOrders} pending fulfillment
                    </span>
                </div>

                <div className="dash-kpi-card" onClick={() => navigate(`${ADMIN_PATH}/clients`)} role="button" tabIndex={0}>
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Clients</span>
                        <span className="dash-kpi-icon"><Users size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">{uniqueClients.size}</strong>
                    <span className="dash-kpi-meta">Unique phone profiles</span>
                </div>

                <div className="dash-kpi-card" onClick={() => navigate(`${ADMIN_PATH}/products`)} role="button" tabIndex={0}>
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Products</span>
                        <span className="dash-kpi-icon"><Package size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">{data.products.length}</strong>
                    <span className={`dash-kpi-meta tabular-nums ${outOfStockProducts > 0 ? 'danger' : ''}`}>
                        {outOfStockProducts > 0 ? `${outOfStockProducts} out of stock` : 'All items in stock'}
                    </span>
                </div>

                <div className="dash-kpi-card" onClick={() => navigate(`${ADMIN_PATH}/messages`)} role="button" tabIndex={0}>
                    <div className="dash-kpi-top">
                        <span className="dash-kpi-label">Services / Inbox</span>
                        <span className="dash-kpi-icon"><MessageSquare size={18} /></span>
                    </div>
                    <strong className="dash-kpi-value tabular-nums">
                        {data.services.length} <small>/ {data.pendingMessages} msg</small>
                    </strong>
                    <span className={`dash-kpi-meta ${data.pendingMessages > 0 ? 'warn' : ''}`}>
                        {data.pendingMessages > 0 ? 'Unread messages waiting' : 'Inbox all caught up'}
                    </span>
                </div>
            </section>

            {/* Order Pipeline Bar */}
            {data.orders.length > 0 && (
                <section className="dash-panel">
                    <div className="dash-panel-head">
                        <h2>Order Status Breakdown</h2>
                        <span className="dash-panel-sub tabular-nums">{data.orders.length} total orders</span>
                    </div>
                    <div className="dash-bar-track">
                        {orderStatuses.map((s) =>
                            s.count > 0 ? (
                                <div
                                    key={s.key}
                                    className="dash-bar-seg"
                                    style={{ width: `${(s.count / totalOrderCount) * 100}%`, background: s.color }}
                                    title={`${s.label}: ${s.count}`}
                                />
                            ) : null
                        )}
                    </div>
                    <div className="dash-bar-legend">
                        {orderStatuses.map((s) => (
                            <span key={s.key} className="dash-legend-item tabular-nums">
                                <i style={{ background: s.color }} />
                                {s.label}: <strong>{s.count}</strong>
                            </span>
                        ))}
                    </div>
                </section>
            )}

            {/* Recent Activity Panels */}
            <section className="dash-split-grid">
                <div className="dash-panel">
                    <div className="dash-panel-head">
                        <h2>Recent Appointments</h2>
                        <Link to={`${ADMIN_PATH}/appointments`} className="dash-link">
                            View all <ArrowUpRight size={14} />
                        </Link>
                    </div>
                    {recentAppointments.length === 0 ? (
                        <div className="dash-empty">No appointments yet.</div>
                    ) : (
                        <div className="dash-list">
                            {recentAppointments.map((appt) => (
                                <div key={appt._id} className="dash-list-row">
                                    <div className="dash-list-main">
                                        <strong>{appt.guest?.name || appt.user?.username || 'Guest'}</strong>
                                        <span>
                                            {appt.service?.name || 'Service'} ·{' '}
                                            <span className="tabular-nums">
                                                {new Date(appt.date).toLocaleDateString()}
                                            </span>
                                        </span>
                                    </div>
                                    <span className={`dash-pill ${appt.status}`}>{appt.status}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="dash-panel">
                    <div className="dash-panel-head">
                        <h2>Recent Orders</h2>
                        <Link to={`${ADMIN_PATH}/orders`} className="dash-link">
                            View all <ArrowUpRight size={14} />
                        </Link>
                    </div>
                    {recentOrders.length === 0 ? (
                        <div className="dash-empty">No orders yet.</div>
                    ) : (
                        <div className="dash-list">
                            {recentOrders.map((order) => (
                                <div key={order._id} className="dash-list-row">
                                    <div className="dash-list-main">
                                        <strong>{order.customerName}</strong>
                                        <span className="tabular-nums">
                                            #{order._id.slice(-5).toUpperCase()} · {Number(order.totalAmount).toFixed(0)} DZD
                                        </span>
                                    </div>
                                    <span className={`dash-pill ${order.status}`}>{order.status}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* Quick Actions Module Cards */}
            <section className="dash-modules-section">
                <div className="dash-panel-head" style={{ marginBottom: '1.1rem' }}>
                    <h2>Manage Modules</h2>
                </div>
                <div className="dash-modules-grid">
                    {quickModules.map((mod) => {
                        const Icon = mod.icon;
                        return (
                            <button
                                key={mod.title}
                                type="button"
                                className="dash-module-card"
                                onClick={() => navigate(mod.path)}
                            >
                                <div className="dash-module-icon">
                                    <Icon size={20} />
                                </div>
                                <div className="dash-module-info">
                                    <div className="dash-module-title-row">
                                        <strong>{mod.title}</strong>
                                        {mod.badge && <span className="dash-module-badge tabular-nums">{mod.badge}</span>}
                                    </div>
                                    <span>{mod.desc}</span>
                                </div>
                                <ArrowUpRight size={16} className="dash-module-arrow" />
                            </button>
                        );
                    })}
                </div>
            </section>
        </div>
    );
};

export default AdminDashboard;
