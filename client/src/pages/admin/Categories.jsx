import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Trash2, X, ArrowLeft, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import confirmToast from '../../utils/confirmToast';

const AdminCategories = () => {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [newCategory, setNewCategory] = useState('');
    const [showModal, setShowModal] = useState(false);
    const ADMIN_PATH = import.meta.env.VITE_ADMIN_PATH;

    useEffect(() => {
        const fetchCategories = async () => {
            try {
                const res = await api.get('/api/categories');
                setCategories(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load categories');
            } finally {
                setLoading(false);
            }
        };
        fetchCategories();
    }, []);

    const handleAddCategory = async (e) => {
        e.preventDefault();
        try {
            const res = await api.post('/api/categories', { name: newCategory });
            setCategories((prev) => [...prev, res.data]);
            toast.success('Category added successfully');
            setNewCategory('');
            setShowModal(false);
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Failed to add category');
        }
    };

    const handleDeleteCategory = (id) => {
        confirmToast('Are you sure? This might affect products using this category.', async () => {
            try {
                await api.delete(`/api/categories/${id}`);
                setCategories((prev) => prev.filter((c) => c._id !== id));
                toast.success('Category deleted');
            } catch (err) {
                console.error(err);
                toast.error('Failed to delete category');
            }
        });
    };

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <Link to={`${ADMIN_PATH}/products`} className="adm-back-link">
                <ArrowLeft size={16} /> Back to Products
            </Link>

            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Shop Organization</span>
                    <h1 className="adm-title">Categories</h1>
                    <p className="adm-subtitle">Create and manage filter categories for your storefront.</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={18} /> Add Category
                    </button>
                </div>
            </header>

            {categories.length === 0 ? (
                <div className="adm-empty">
                    <Tag size={36} color="#d4a373" />
                    <h3>No categories yet</h3>
                    <p>Click "Add Category" to organize your products.</p>
                </div>
            ) : (
                <div className="adm-cat-grid">
                    {categories.map((category) => (
                        <div key={category._id} className="adm-cat-card">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
                                <span className="adm-kpi-icon" style={{ width: '36px', height: '36px' }}>
                                    <Tag size={16} />
                                </span>
                                <strong style={{ color: 'var(--light)', fontSize: '0.98rem' }}>{category.name}</strong>
                            </div>
                            <button
                                type="button"
                                className="adm-icon-btn bad"
                                onClick={() => handleDeleteCategory(category._id)}
                                title="Delete category"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="adm-modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '440px' }}>
                        <div className="adm-modal-head">
                            <h3>Add New Category</h3>
                            <button type="button" className="adm-icon-btn" onClick={() => setShowModal(false)}>
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleAddCategory} className="adm-form">
                            <div className="adm-field">
                                <label>Category Name</label>
                                <input
                                    type="text"
                                    value={newCategory}
                                    onChange={(e) => setNewCategory(e.target.value)}
                                    placeholder="e.g. Oils & Serums"
                                    required
                                    autoFocus
                                />
                            </div>
                            <div className="adm-modal-foot">
                                <button type="button" className="adm-btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                                <button type="submit" className="adm-btn-primary">Add Category</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminCategories;
