import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar, Check, X, Clock, CheckCircle2, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const AdminAppointments = () => {
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filterType, setFilterType] = useState('all');
    const [filterMode, setFilterMode] = useState('scheduled');
    const [dateFilter, setDateFilter] = useState(new Date());
    const [selectedAppointment, setSelectedAppointment] = useState(null);

    const fetchAppointments = async () => {
        try {
            const res = await api.get('/api/appointments');
            const sorted = (Array.isArray(res.data) ? res.data : []).sort(
                (a, b) => new Date(b.date) - new Date(a.date)
            );
            setAppointments(sorted);
        } catch (err) {
            console.error(err);
            setError(err.response?.data?.message || err.message || 'Failed to fetch appointments');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAppointments();
    }, []);

    const updateStatus = async (id, status) => {
        try {
            await api.patch(`/api/appointments/${id}/status`, { status });
            setAppointments((prev) => prev.map((a) => (a._id === id ? { ...a, status } : a)));
            if (selectedAppointment && selectedAppointment._id === id) {
                setSelectedAppointment((prev) => ({ ...prev, status }));
            }
            toast.success(`Appointment marked as ${status}`);
            window.dispatchEvent(new Event('appointmentStatusChanged'));
        } catch (err) {
            console.error('Failed to update status', err);
            toast.error(err.response?.data?.message || 'Failed to update status');
        }
    };

    const filteredAppointments = appointments.filter((apt) => {
        if (filterType === 'all') return true;
        const targetAptDate = filterMode === 'created' ? apt.createdAt : apt.date;
        const aptDate = new Date(targetAptDate);

        if (filterType === 'custom') {
            if (!dateFilter) return true;
            return (
                aptDate.getFullYear() === dateFilter.getFullYear() &&
                aptDate.getMonth() === dateFilter.getMonth() &&
                aptDate.getDate() === dateFilter.getDate()
            );
        }

        const targetDate = new Date();
        if (filterType === 'tomorrow') targetDate.setDate(targetDate.getDate() + 1);
        return (
            aptDate.getFullYear() === targetDate.getFullYear() &&
            aptDate.getMonth() === targetDate.getMonth() &&
            aptDate.getDate() === targetDate.getDate()
        );
    });

    const pendingCount = appointments.filter((a) => a.status === 'pending').length;
    const confirmedCount = appointments.filter((a) => a.status === 'confirmed').length;
    const cancelledCount = appointments.filter((a) => a.status === 'cancelled').length;

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;
    if (error) return <div className="adm-page"><div className="adm-empty"><h3>Error</h3><p>{error}</p></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Booking Queue</span>
                    <h1 className="adm-title">Appointments</h1>
                    <p className="adm-subtitle">Review incoming requests, confirm slots, and manage your calendar.</p>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Calendar size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Total Bookings</span>
                        <strong className="adm-kpi-value tabular-nums">{appointments.length}</strong>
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
                        <span className="adm-kpi-label">Confirmed</span>
                        <strong className="adm-kpi-value tabular-nums">{confirmedCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon bad"><XCircle size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Cancelled</span>
                        <strong className="adm-kpi-value tabular-nums">{cancelledCount}</strong>
                    </div>
                </div>
            </section>

            <div className="adm-toolbar">
                <div className="adm-tabs">
                    {[
                        { id: 'all', label: 'All' },
                        { id: 'today', label: 'Today' },
                        { id: 'tomorrow', label: 'Tomorrow' },
                        { id: 'custom', label: 'Custom Date' }
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            className={`adm-tab ${filterType === tab.id ? 'active' : ''}`}
                            onClick={() => setFilterType(tab.id)}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="adm-tabs" style={{ marginLeft: 'auto' }}>
                    <button
                        type="button"
                        className={`adm-tab ${filterMode === 'scheduled' ? 'active' : ''}`}
                        onClick={() => setFilterMode('scheduled')}
                    >
                        By Slot Date
                    </button>
                    <button
                        type="button"
                        className={`adm-tab ${filterMode === 'created' ? 'active' : ''}`}
                        onClick={() => setFilterMode('created')}
                    >
                        By Created
                    </button>
                </div>

                {filterType === 'custom' && (
                    <DatePicker
                        selected={dateFilter}
                        onChange={(date) => setDateFilter(date)}
                        dateFormat="dd/MM/yyyy"
                        className="adm-date-input"
                    />
                )}
            </div>

            {filteredAppointments.length === 0 ? (
                <div className="adm-empty">
                    <Calendar size={36} color="#d4a373" />
                    <h3>No appointments found</h3>
                    <p>{filterType === 'all' ? 'New bookings will appear here automatically.' : 'No bookings match the selected date filter.'}</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Client</th>
                                <th>Service</th>
                                <th>Date</th>
                                <th>Status</th>
                                <th>Notes</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredAppointments.map((apt) => {
                                const clientName = apt.guest?.name || apt.user?.username || 'Unknown';
                                return (
                                    <tr
                                        key={apt._id}
                                        className="clickable"
                                        onClick={() => setSelectedAppointment(apt)}
                                    >
                                        <td data-label="Client">
                                            <div className="adm-user-row">
                                                <span className="adm-avatar">{clientName.charAt(0).toUpperCase()}</span>
                                                <div className="adm-cell-stack">
                                                    <strong>{clientName}</strong>
                                                    <span className="tabular-nums">{apt.guest?.phone || 'N/A'}</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td data-label="Service">
                                            <span className="adm-tag">{apt.service?.name || 'Service Deleted'}</span>
                                        </td>
                                        <td data-label="Date" className="tabular-nums">
                                            {new Date(apt.date).toLocaleDateString()}
                                        </td>
                                        <td data-label="Status">
                                            <span className={`adm-pill ${apt.status}`}>{apt.status}</span>
                                        </td>
                                        <td data-label="Notes">
                                            <span style={{ color: 'var(--muted)', fontSize: '0.84rem' }}>
                                                {apt.notes ? (apt.notes.length > 28 ? `${apt.notes.slice(0, 28)}…` : apt.notes) : '—'}
                                            </span>
                                        </td>
                                        <td data-label="Actions">
                                            {apt.status === 'pending' ? (
                                                <div className="adm-row-actions">
                                                    <button
                                                        type="button"
                                                        className="adm-icon-btn ok"
                                                        title="Approve"
                                                        onClick={(e) => { e.stopPropagation(); updateStatus(apt._id, 'confirmed'); }}
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="adm-icon-btn bad"
                                                        title="Decline"
                                                        onClick={(e) => { e.stopPropagation(); updateStatus(apt._id, 'cancelled'); }}
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <span style={{ color: 'var(--muted)', fontSize: '0.8rem' }}>—</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedAppointment && (
                <div className="adm-modal-overlay" onClick={() => setSelectedAppointment(null)}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <h3>Appointment Details</h3>
                            <button type="button" className="adm-icon-btn" onClick={() => setSelectedAppointment(null)}>
                                <X size={18} />
                            </button>
                        </div>

                        <div className="adm-detail-grid">
                            <div className="adm-detail-box">
                                <span>Client Name</span>
                                <strong>{selectedAppointment.guest?.name || selectedAppointment.user?.username || 'Unknown'}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Phone</span>
                                <strong className="tabular-nums">{selectedAppointment.guest?.phone || 'N/A'}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Service</span>
                                <strong>{selectedAppointment.service?.name || 'Service Deleted'}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Status</span>
                                <span className={`adm-pill ${selectedAppointment.status}`}>{selectedAppointment.status}</span>
                            </div>
                            <div className="adm-detail-box">
                                <span>Scheduled Date</span>
                                <strong className="tabular-nums" style={{ color: 'var(--primary)' }}>
                                    {new Date(selectedAppointment.date).toLocaleDateString()}
                                </strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Booked On</span>
                                <strong className="tabular-nums">{new Date(selectedAppointment.createdAt).toLocaleString()}</strong>
                            </div>
                            <div className="adm-detail-box full">
                                <span>Notes</span>
                                <strong style={{ fontWeight: 400, color: 'var(--muted)' }}>
                                    {selectedAppointment.notes || 'No notes provided.'}
                                </strong>
                            </div>
                        </div>

                        <div className="adm-modal-foot">
                            {selectedAppointment.status === 'pending' && (
                                <>
                                    <button
                                        type="button"
                                        className="adm-btn-danger"
                                        onClick={() => updateStatus(selectedAppointment._id, 'cancelled')}
                                    >
                                        <X size={16} /> Decline
                                    </button>
                                    <button
                                        type="button"
                                        className="adm-btn-primary"
                                        onClick={() => updateStatus(selectedAppointment._id, 'confirmed')}
                                    >
                                        <Check size={16} /> Approve
                                    </button>
                                </>
                            )}
                            <button type="button" className="adm-btn-ghost" onClick={() => setSelectedAppointment(null)}>
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminAppointments;
