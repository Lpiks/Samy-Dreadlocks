import React, { useState, useEffect } from 'react';
import { Trash2, Check, Mail, Clock, CheckCircle2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import confirmToast from '../../utils/confirmToast';

const AdminMessages = () => {
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedMessage, setSelectedMessage] = useState(null);

    const fetchMessages = async () => {
        try {
            const res = await api.get('/api/messages');
            setMessages(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || err.message || 'Failed to fetch messages');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMessages();
        const interval = setInterval(fetchMessages, 15000);
        return () => clearInterval(interval);
    }, []);

    const deleteMessage = (e, id) => {
        if (e) e.stopPropagation();
        confirmToast('Are you sure you want to delete this message?', async () => {
            try {
                await api.delete(`/api/messages/${id}`);
                setMessages((prev) => prev.filter((msg) => msg._id !== id));
                if (selectedMessage && selectedMessage._id === id) setSelectedMessage(null);
                toast.success('Message deleted');
            } catch (err) {
                console.error('Failed to delete message', err);
                toast.error('Failed to delete message');
            }
        });
    };

    const toggleStatus = async (e, id, currentStatus) => {
        if (e) e.stopPropagation();
        const newStatus = currentStatus === 'responded' ? 'pending' : 'responded';
        try {
            await api.patch(`/api/messages/${id}/status`, { status: newStatus });
            setMessages((prev) => prev.map((msg) => (msg._id === id ? { ...msg, status: newStatus } : msg)));
            if (selectedMessage && selectedMessage._id === id) {
                setSelectedMessage((prev) => ({ ...prev, status: newStatus }));
            }
            toast.success(`Marked as ${newStatus}`);
        } catch (err) {
            console.error('Failed to update status', err);
            toast.error('Failed to update status');
        }
    };

    const pendingCount = messages.filter((m) => (m.status || 'pending') === 'pending').length;
    const respondedCount = messages.filter((m) => m.status === 'responded').length;

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;
    if (error) return <div className="adm-page"><div className="adm-empty"><h3>Error</h3><p>{error}</p></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Client Inbox</span>
                    <h1 className="adm-title">Messages</h1>
                    <p className="adm-subtitle">Review contact form inquiries and track responses.</p>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Mail size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Total</span>
                        <strong className="adm-kpi-value tabular-nums">{messages.length}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon warn"><Clock size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Pending</span>
                        <strong className="adm-kpi-value tabular-nums">{pendingCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon ok"><CheckCircle2 size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Responded</span>
                        <strong className="adm-kpi-value tabular-nums">{respondedCount}</strong>
                    </div>
                </div>
            </section>

            {messages.length === 0 ? (
                <div className="adm-empty">
                    <Mail size={36} color="#d4a373" />
                    <h3>Inbox is empty</h3>
                    <p>Customer inquiries submitted through Contact will appear here.</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Sender</th>
                                <th>Subject</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {messages.map((msg) => (
                                <tr
                                    key={msg._id}
                                    className={`clickable ${msg.status === 'responded' ? 'muted-row' : ''}`}
                                    onClick={() => setSelectedMessage(msg)}
                                >
                                    <td data-label="Sender">
                                        <div className="adm-user-row">
                                            <span className="adm-avatar">{(msg.name || 'G').charAt(0).toUpperCase()}</span>
                                            <div className="adm-cell-stack">
                                                <strong>{msg.name}</strong>
                                                <span className="tabular-nums">{msg.phone || msg.email}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Subject">
                                        <div className="adm-cell-stack">
                                            <strong>{msg.subject}</strong>
                                            <span>{msg.message}</span>
                                        </div>
                                    </td>
                                    <td data-label="Date" className="tabular-nums">
                                        {new Date(msg.date).toLocaleDateString()}
                                    </td>
                                    <td data-label="Status">
                                        <span className={`adm-pill ${msg.status || 'pending'}`}>
                                            {msg.status || 'pending'}
                                        </span>
                                    </td>
                                    <td data-label="Actions">
                                        <div className="adm-row-actions">
                                            {msg.status !== 'responded' && (
                                                <button
                                                    type="button"
                                                    className="adm-icon-btn ok"
                                                    onClick={(e) => toggleStatus(e, msg._id, msg.status || 'pending')}
                                                    title="Mark as responded"
                                                >
                                                    <Check size={16} />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                className="adm-icon-btn bad"
                                                onClick={(e) => deleteMessage(e, msg._id)}
                                                title="Delete message"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedMessage && (
                <div className="adm-modal-overlay" onClick={() => setSelectedMessage(null)}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <h3>{selectedMessage.subject}</h3>
                            <button type="button" className="adm-icon-btn" onClick={() => setSelectedMessage(null)}>
                                <X size={18} />
                            </button>
                        </div>
                        <div className="adm-detail-grid">
                            <div className="adm-detail-box">
                                <span>Sender</span>
                                <strong>{selectedMessage.name}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Phone</span>
                                <strong className="tabular-nums">{selectedMessage.phone || '—'}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Received</span>
                                <strong className="tabular-nums">{new Date(selectedMessage.date).toLocaleString()}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Status</span>
                                <span className={`adm-pill ${selectedMessage.status || 'pending'}`}>
                                    {selectedMessage.status || 'pending'}
                                </span>
                            </div>
                            <div className="adm-detail-box full">
                                <span>Message</span>
                                <strong style={{ fontWeight: 400, color: 'var(--muted)', lineHeight: 1.65 }}>
                                    {selectedMessage.message}
                                </strong>
                            </div>
                        </div>
                        <div className="adm-modal-foot">
                            <button
                                type="button"
                                className="adm-btn-danger"
                                onClick={(e) => deleteMessage(e, selectedMessage._id)}
                            >
                                <Trash2 size={16} /> Delete
                            </button>
                            <button
                                type="button"
                                className="adm-btn-primary"
                                onClick={(e) => toggleStatus(e, selectedMessage._id, selectedMessage.status || 'pending')}
                            >
                                <Check size={16} /> {selectedMessage.status === 'responded' ? 'Mark Pending' : 'Mark Responded'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminMessages;
