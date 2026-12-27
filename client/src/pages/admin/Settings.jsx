import React, { useState, useEffect } from 'react';
import { Save, Clock, CalendarOff, Plus, Trash2 } from 'lucide-react';
import Select from 'react-select';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const toLocalDateKey = (date) => {
    if (!date) return '';
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
};

const timeSelectOptions = (() => {
    const options = [];
    for (let i = 0; i < 24; i++) {
        for (let j = 0; j < 60; j += 30) {
            const label = `${String(i).padStart(2, '0')}:${String(j).padStart(2, '0')}`;
            options.push({ value: label, label });
        }
    }
    return options;
})();

const timeSelectStyles = {
    control: (base) => ({
        ...base,
        background: 'transparent',
        border: 'none',
        boxShadow: 'none',
        cursor: 'pointer',
        minHeight: '34px',
        width: '100%'
    }),
    valueContainer: (base) => ({ ...base, padding: '0 4px', justifyContent: 'center' }),
    singleValue: (base) => ({ ...base, color: '#fefae0', fontSize: '0.92rem', fontWeight: 600 }),
    dropdownIndicator: (base) => ({ ...base, color: 'rgba(254, 250, 224, 0.5)', padding: '2px' }),
    indicatorSeparator: () => ({ display: 'none' }),
    menuPortal: (base) => ({ ...base, zIndex: 1500 }),
    menu: (base) => ({
        ...base,
        background: '#1f1f1f',
        border: '1px solid rgba(212, 163, 115, 0.25)',
        borderRadius: '10px',
        overflow: 'hidden'
    }),
    option: (base, { isFocused, isSelected }) => ({
        ...base,
        backgroundColor: isSelected ? '#d4a373' : isFocused ? 'rgba(212, 163, 115, 0.16)' : 'transparent',
        color: isSelected ? '#161616' : '#fefae0',
        cursor: 'pointer',
        textAlign: 'center',
        fontSize: '0.9rem'
    })
};

const AdminSettings = () => {
    const [schedule, setSchedule] = useState([]);
    const [blockedDates, setBlockedDates] = useState([]);
    const [newBlockDate, setNewBlockDate] = useState(null);
    const [newBlockReason, setNewBlockReason] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [blocking, setBlocking] = useState(false);

    useEffect(() => {
        const fetchAll = async () => {
            try {
                const [schedRes, blockRes] = await Promise.allSettled([
                    api.get('/api/settings/schedule'),
                    api.get('/api/settings/blocked-dates')
                ]);
                if (schedRes.status === 'fulfilled' && Array.isArray(schedRes.value.data)) {
                    setSchedule(schedRes.value.data);
                }
                if (blockRes.status === 'fulfilled' && Array.isArray(blockRes.value.data)) {
                    setBlockedDates(blockRes.value.data);
                }
            } catch (error) {
                console.error('Error fetching settings:', error);
                toast.error('Failed to load schedule settings');
            } finally {
                setLoading(false);
            }
        };
        fetchAll();
    }, []);

    const handleToggleOpen = (dayIndex) => {
        setSchedule((prev) =>
            prev.map((s) => (s.dayOfWeek === dayIndex ? { ...s, isOpen: !s.isOpen } : s))
        );
    };

    const handleTimeChange = (dayIndex, field, value) => {
        setSchedule((prev) =>
            prev.map((s) => (s.dayOfWeek === dayIndex ? { ...s, [field]: value } : s))
        );
    };

    const saveSettings = async () => {
        setSaving(true);
        try {
            await Promise.all(
                schedule.map((daySetting) =>
                    api.put(`/api/settings/schedule/${daySetting.dayOfWeek}`, {
                        isOpen: daySetting.isOpen,
                        openTime: daySetting.openTime,
                        closeTime: daySetting.closeTime
                    })
                )
            );
            toast.success('Weekly schedule updated!');
        } catch (error) {
            console.error('Error saving schedule:', error);
            toast.error('Failed to save some settings');
        } finally {
            setSaving(false);
        }
    };

    const handleBlockDate = async (e) => {
        e.preventDefault();
        if (!newBlockDate) {
            toast.error('Please pick a date to block');
            return;
        }
        setBlocking(true);
        try {
            const dateKey = toLocalDateKey(newBlockDate);
            const res = await api.post('/api/settings/blocked-dates', {
                date: dateKey,
                reason: newBlockReason.trim() || 'Rest day'
            });
            setBlockedDates((prev) => {
                const filtered = prev.filter((b) => b.date !== res.data.date);
                return [...filtered, res.data].sort((a, b) => a.date.localeCompare(b.date));
            });
            setNewBlockDate(null);
            setNewBlockReason('');
            toast.success(`${dateKey} blocked for bookings`);
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Failed to block date');
        } finally {
            setBlocking(false);
        }
    };

    const handleUnblockDate = async (id, date) => {
        try {
            await api.delete(`/api/settings/blocked-dates/${id}`);
            setBlockedDates((prev) => prev.filter((b) => b._id !== id));
            toast.success(`${date} is now open for bookings`);
        } catch (err) {
            console.error(err);
            toast.error('Failed to unblock date');
        }
    };

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Studio Hours & Rest Days</span>
                    <h1 className="adm-title">Business Schedule</h1>
                    <p className="adm-subtitle">One client per day. Toggle recurring weekly days off or block specific rest dates below.</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-primary" onClick={saveSettings} disabled={saving}>
                        <Save size={16} />
                        <span>{saving ? 'Saving...' : 'Save Weekly Hours'}</span>
                    </button>
                </div>
            </header>

            {/* Specific Rest / Blocked Dates */}
            <section className="dash-panel" style={{ background: 'var(--surface)', border: '1px solid rgba(212, 163, 115, 0.25)', borderRadius: '14px', padding: '1.35rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
                    <CalendarOff size={20} color="#d4a373" />
                    <h2 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--light)' }}>Days Off / Blocked Dates</h2>
                </div>

                <form onSubmit={handleBlockDate} className="adm-toolbar" style={{ background: '#141414', marginBottom: '1rem' }}>
                    <DatePicker
                        selected={newBlockDate}
                        onChange={(date) => setNewBlockDate(date)}
                        minDate={new Date()}
                        dateFormat="dd/MM/yyyy"
                        placeholderText="Pick a rest date..."
                        className="adm-date-input"
                    />
                    <div className="adm-search" style={{ minWidth: '180px' }}>
                        <input
                            type="text"
                            placeholder="Reason (optional, e.g. Rest day)"
                            value={newBlockReason}
                            onChange={(e) => setNewBlockReason(e.target.value)}
                            maxLength={120}
                        />
                    </div>
                    <button type="submit" className="adm-btn-primary" disabled={blocking}>
                        <Plus size={16} />
                        <span>{blocking ? 'Blocking...' : 'Block Day'}</span>
                    </button>
                </form>

                {blockedDates.length === 0 ? (
                    <p style={{ margin: 0, color: 'var(--muted)', fontSize: '0.9rem' }}>
                        No specific dates blocked. Only weekly closed days and confirmed bookings are unavailable.
                    </p>
                ) : (
                    <div className="adm-cat-grid">
                        {blockedDates.map((item) => (
                            <div key={item._id} className="adm-cat-card">
                                <div className="adm-cell-stack">
                                    <strong className="tabular-nums" style={{ color: 'var(--primary)' }}>{item.date}</strong>
                                    <span>{item.reason || 'Rest day'}</span>
                                </div>
                                <button
                                    type="button"
                                    className="adm-icon-btn bad"
                                    onClick={() => handleUnblockDate(item._id, item.date)}
                                    title="Unblock date"
                                    aria-label={`Unblock ${item.date}`}
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Weekly Recurring Schedule */}
            <section className="adm-schedule-grid">
                {daysOfWeek.map((dayName, index) => {
                    const dayData = schedule.find((s) => s.dayOfWeek === index) || {
                        isOpen: false,
                        openTime: '09:00',
                        closeTime: '18:00'
                    };

                    return (
                        <div key={dayName} className={`adm-day-card ${dayData.isOpen ? 'open' : 'closed'}`}>
                            <div className="adm-day-head">
                                <div>
                                    <h3>{dayName}</h3>
                                    <span className={`adm-pill ${dayData.isOpen ? 'ok' : 'bad'}`} style={{ marginTop: '0.35rem' }}>
                                        {dayData.isOpen ? 'Open' : 'Closed'}
                                    </span>
                                </div>
                                <label className="adm-switch">
                                    <input
                                        type="checkbox"
                                        checked={dayData.isOpen}
                                        onChange={() => handleToggleOpen(index)}
                                    />
                                    <span className="adm-switch-track" />
                                </label>
                            </div>

                            {dayData.isOpen && (
                                <div className="adm-time-row">
                                    <div className="adm-time-box">
                                        <Clock size={14} color="#d4a373" style={{ flexShrink: 0 }} />
                                        <div style={{ flex: 1 }}>
                                            <Select
                                                value={{ value: dayData.openTime, label: dayData.openTime }}
                                                onChange={(opt) => handleTimeChange(index, 'openTime', opt.value)}
                                                options={timeSelectOptions}
                                                menuPortalTarget={document.body}
                                                styles={timeSelectStyles}
                                                isSearchable={false}
                                            />
                                        </div>
                                    </div>
                                    <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>until</span>
                                    <div className="adm-time-box">
                                        <Clock size={14} color="#d4a373" style={{ flexShrink: 0 }} />
                                        <div style={{ flex: 1 }}>
                                            <Select
                                                value={{ value: dayData.closeTime, label: dayData.closeTime }}
                                                onChange={(opt) => handleTimeChange(index, 'closeTime', opt.value)}
                                                options={timeSelectOptions}
                                                menuPortalTarget={document.body}
                                                styles={timeSelectStyles}
                                                isSearchable={false}
                                            />
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </section>
        </div>
    );
};

export default AdminSettings;
