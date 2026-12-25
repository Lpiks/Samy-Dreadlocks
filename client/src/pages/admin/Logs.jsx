import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlert, RefreshCw, Activity, AlertTriangle, CheckCircle2, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const CATEGORIES = ['all', 'auth', 'appointment', 'order', 'product', 'service', 'message', 'settings', 'system'];

const AdminLogs = () => {
    const [logs, setLogs] = useState([]);
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchLogs = useCallback(async (isRefresh = false) => {
        if (isRefresh) setRefreshing(true);
        try {
            const res = await api.get(`/api/logs?category=${category}&limit=200`);
            setLogs(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error('Failed to load audit logs:', err);
            toast.error('Failed to load audit logs');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, [category]);

    useEffect(() => {
        fetchLogs();
    }, [fetchLogs]);

    const filtered = logs.filter((log) => {
        const q = search.toLowerCase();
        if (!q) return true;
        return (
            (log.action || '').toLowerCase().includes(q) ||
            (log.actor || '').toLowerCase().includes(q) ||
            (log.details || '').toLowerCase().includes(q) ||
            (log.ip || '').toLowerCase().includes(q)
        );
    });

    const successCount = logs.filter((l) => l.status === 'success').length;
    const warningCount = logs.filter((l) => l.status === 'warning' || l.status === 'error').length;
    const authCount = logs.filter((l) => l.category === 'auth').length;

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Security & Law 18-07 Traceability</span>
                    <h1 className="adm-title">Audit Logs</h1>
                    <p className="adm-subtitle">Persistent record of logins, bookings, orders, and admin actions (retained 180 days).</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-ghost" onClick={() => fetchLogs(true)} disabled={refreshing}>
                        <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
                        <span>{refreshing ? 'Refreshing...' : 'Refresh'}</span>
                    </button>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Activity size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Events Loaded</span>
                        <strong className="adm-kpi-value tabular-nums">{logs.length}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon ok"><CheckCircle2 size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Successful</span>
                        <strong className="adm-kpi-value tabular-nums">{successCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon warn"><AlertTriangle size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Warnings / Errors</span>
                        <strong className="adm-kpi-value tabular-nums">{warningCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><ShieldAlert size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Auth Events</span>
                        <strong className="adm-kpi-value tabular-nums">{authCount}</strong>
                    </div>
                </div>
            </section>

            <div className="adm-toolbar">
                <div className="adm-search">
                    <Search size={17} color="#d4a373" />
                    <input
                        type="text"
                        placeholder="Search by action, actor, details, or IP..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="adm-tabs">
                    {CATEGORIES.map((cat) => (
                        <button
                            key={cat}
                            type="button"
                            className={`adm-tab ${category === cat ? 'active' : ''}`}
                            style={{ textTransform: 'capitalize' }}
                            onClick={() => setCategory(cat)}
                        >
                            {cat}
                        </button>
                    ))}
                </div>
            </div>

            {filtered.length === 0 ? (
                <div className="adm-empty">
                    <ShieldAlert size={36} color="#d4a373" />
                    <h3>No logs recorded yet</h3>
                    <p>Admin logins, booking updates, and order events will appear here automatically.</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Timestamp</th>
                                <th>Action</th>
                                <th>Category</th>
                                <th>Actor</th>
                                <th>Details</th>
                                <th>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((log) => (
                                <tr key={log._id}>
                                    <td data-label="Timestamp" className="tabular-nums" style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
                                        {new Date(log.createdAt).toLocaleString()}
                                    </td>
                                    <td data-label="Action">
                                        <strong style={{ fontSize: '0.84rem', letterSpacing: '0.02em' }}>{log.action}</strong>
                                    </td>
                                    <td data-label="Category">
                                        <span className="adm-tag" style={{ textTransform: 'capitalize' }}>{log.category}</span>
                                    </td>
                                    <td data-label="Actor">
                                        <div className="adm-cell-stack">
                                            <strong>{log.actor}</strong>
                                            <span className="tabular-nums">{log.ip || '—'}</span>
                                        </div>
                                    </td>
                                    <td data-label="Details" style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                                        {log.details || '—'}
                                    </td>
                                    <td data-label="Status">
                                        <span className={`adm-pill ${log.status === 'success' ? 'ok' : log.status === 'error' ? 'bad' : ''}`}>
                                            {log.status}
                                        </span>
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

export default AdminLogs;
