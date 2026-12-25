import React, { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, X, Clock, Scissors } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import ImageUpload from '../../components/ImageUpload';
import confirmToast from '../../utils/confirmToast';

const ServiceMedia = ({ src, alt }) => {
    const [broken, setBroken] = useState(false);
    if (!src || broken) {
        return (
            <div className="adm-card-media">
                <Scissors size={32} />
            </div>
        );
    }
    return (
        <div className="adm-card-media">
            <img src={src} alt={alt} onError={() => setBroken(true)} />
        </div>
    );
};

const AdminServices = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [editingService, setEditingService] = useState(null);
    const [formData, setFormData] = useState({
        name: '',
        description: '',
        price: '',
        duration: '',
        imageUrl: ''
    });

    useEffect(() => {
        const fetchServices = async () => {
            try {
                const res = await api.get('/api/services');
                setServices(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load services');
            } finally {
                setLoading(false);
            }
        };
        fetchServices();
    }, []);

    const handleInputChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const resetForm = () => {
        setFormData({ name: '', description: '', price: '', duration: '', imageUrl: '' });
        setEditingService(null);
        setShowModal(false);
    };

    const handleEditClick = (service) => {
        setEditingService(service);
        setFormData({
            name: service.name,
            description: service.description,
            price: service.price,
            duration: service.duration,
            imageUrl: service.imageUrl || ''
        });
        setShowModal(true);
    };

    const handleDeleteClick = (id) => {
        confirmToast('Are you sure you want to delete this service?', async () => {
            try {
                await api.delete(`/api/services/${id}`);
                setServices((prev) => prev.filter((s) => s._id !== id));
                toast.success('Service deleted successfully');
            } catch (err) {
                console.error(err);
                toast.error('Failed to delete service');
            }
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (editingService) {
                const res = await api.put(`/api/services/${editingService._id}`, formData);
                setServices((prev) => prev.map((s) => (s._id === editingService._id ? res.data : s)));
                toast.success('Service updated');
            } else {
                const res = await api.post('/api/services', formData);
                setServices((prev) => [...prev, res.data]);
                toast.success('Service created');
            }
            resetForm();
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Operation failed');
        }
    };

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Salon Catalog</span>
                    <h1 className="adm-title">Services</h1>
                    <p className="adm-subtitle">Manage your styling services, pricing, and appointment durations.</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-primary" onClick={() => { resetForm(); setShowModal(true); }}>
                        <Plus size={18} /> Add Service
                    </button>
                </div>
            </header>

            {services.length === 0 ? (
                <div className="adm-empty">
                    <Scissors size={36} color="#d4a373" />
                    <h3>No services yet</h3>
                    <p>Add your first salon service to accept bookings.</p>
                </div>
            ) : (
                <div className="adm-grid-cards">
                    {services.map((service) => (
                        <article key={service._id} className="adm-card">
                            <ServiceMedia src={service.imageUrl} alt={service.name} />
                            <div className="adm-card-body">
                                <h3>{service.name}</h3>
                                <p>{service.description}</p>
                                <div className="adm-card-footer">
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                                        <span className="adm-price tabular-nums">{service.price} DZD</span>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: 'var(--muted)' }}>
                                            <Clock size={13} /> {service.duration}
                                        </span>
                                    </div>
                                    <div className="adm-row-actions">
                                        <button type="button" className="adm-icon-btn" onClick={() => handleEditClick(service)} title="Edit service">
                                            <Pencil size={15} />
                                        </button>
                                        <button type="button" className="adm-icon-btn bad" onClick={() => handleDeleteClick(service._id)} title="Delete service">
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="adm-modal-overlay" onClick={resetForm}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <h3>{editingService ? 'Edit Service' : 'Add New Service'}</h3>
                            <button type="button" className="adm-icon-btn" onClick={resetForm}>
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="adm-form">
                            <div className="adm-field">
                                <label>Service Name</label>
                                <input type="text" name="name" value={formData.name} onChange={handleInputChange} required />
                            </div>
                            <div className="adm-field">
                                <label>Description</label>
                                <textarea name="description" rows="3" value={formData.description} onChange={handleInputChange} required />
                            </div>
                            <div className="adm-form-row">
                                <div className="adm-field">
                                    <label>Price (DZD)</label>
                                    <input type="number" name="price" value={formData.price} onChange={handleInputChange} required />
                                </div>
                                <div className="adm-field">
                                    <label>Duration (e.g. "2 hours")</label>
                                    <input type="text" name="duration" value={formData.duration} onChange={handleInputChange} required />
                                </div>
                            </div>
                            <div className="adm-field">
                                <label>Service Image</label>
                                <ImageUpload
                                    imageUrl={formData.imageUrl}
                                    onImageUpload={(url) => setFormData((prev) => ({ ...prev, imageUrl: url }))}
                                />
                            </div>
                            <div className="adm-modal-foot">
                                <button type="button" className="adm-btn-ghost" onClick={resetForm}>Cancel</button>
                                <button type="submit" className="adm-btn-primary">Save Service</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminServices;
