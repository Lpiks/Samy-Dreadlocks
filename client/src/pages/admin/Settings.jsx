import React, { useState, useEffect } from 'react';
import { Save, Clock } from 'lucide-react';
import Select from 'react-select';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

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
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        const fetchSchedule = async () => {
            try {
                const res = await api.get('/api/settings/schedule');
                setSchedule(Array.isArray(res.data) ? res.data : []);
            } catch (error) {
                console.error('Error fetching schedule:', error);
                toast.error('Failed to load schedule settings');
            } finally {
                setLoading(false);
            }
        };
        fetchSchedule();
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
            toast.success('Schedule updated successfully!');
        } catch (error) {
            console.error('Error saving schedule:', error);
            toast.error('Failed to save some settings');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Studio Hours</span>
                    <h1 className="adm-title">Business Schedule</h1>
                    <p className="adm-subtitle">Control which days and hours are open for online booking.</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-primary" onClick={saveSettings} disabled={saving}>
                        <Save size={16} />
                        <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                </div>
            </header>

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
