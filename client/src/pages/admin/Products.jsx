import React, { useState, useEffect } from 'react';
import Select from 'react-select';
import { Plus, Edit2, Trash2, X, Search, Package, CheckCircle2, AlertCircle, Tag } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import ImageUpload from '../../components/ImageUpload';
import confirmToast from '../../utils/confirmToast';

const selectStyles = {
    control: (base, state) => ({
        ...base,
        backgroundColor: '#141414',
        borderColor: state.isFocused ? '#d4a373' : 'rgba(255, 255, 255, 0.12)',
        borderRadius: '10px',
        boxShadow: 'none',
        minHeight: '42px',
        cursor: 'pointer',
        '&:hover': { borderColor: '#d4a373' }
    }),
    menu: (base) => ({
        ...base,
        backgroundColor: '#1f1f1f',
        border: '1px solid rgba(212, 163, 115, 0.25)',
        borderRadius: '10px',
        overflow: 'hidden',
        zIndex: 1400
    }),
    menuPortal: (base) => ({ ...base, zIndex: 1400 }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isSelected
            ? '#d4a373'
            : state.isFocused
                ? 'rgba(212, 163, 115, 0.16)'
                : 'transparent',
        color: state.isSelected ? '#161616' : '#fefae0',
        fontSize: '0.9rem',
        cursor: 'pointer'
    }),
    singleValue: (base) => ({ ...base, color: '#fefae0', fontSize: '0.9rem' }),
    input: (base) => ({ ...base, color: '#fefae0' }),
    placeholder: (base) => ({ ...base, color: 'rgba(254, 250, 224, 0.55)' }),
    dropdownIndicator: (base) => ({ ...base, color: 'rgba(254, 250, 224, 0.6)' }),
    indicatorSeparator: () => ({ display: 'none' })
};

const ProductThumb = ({ src, alt }) => {
    const [broken, setBroken] = useState(false);

    if (!src || broken) {
        return (
            <div className="adm-thumb" title="No image available">
                <Package size={20} />
            </div>
        );
    }

    return (
        <div className="adm-thumb">
            <img src={src} alt={alt} onError={() => setBroken(true)} />
        </div>
    );
};

const AdminProducts = () => {
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [currentProduct, setCurrentProduct] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('All');
    const navigate = useNavigate();
    const ADMIN_PATH = import.meta.env.VITE_ADMIN_PATH;

    const [formData, setFormData] = useState({
        name: '',
        category: 'General',
        price: '',
        description: '',
        image: '',
        inStock: true
    });

    const fetchCategories = async () => {
        try {
            const res = await api.get('/api/categories');
            setCategories(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error('Failed to fetch categories', err);
        }
    };

    const fetchProducts = async () => {
        try {
            const res = await api.get('/api/products');
            setProducts(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error(err);
            toast.error('Failed to fetch products');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts();
        fetchCategories();
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            if (isEditing) {
                await api.put(`/api/products/${currentProduct._id}`, formData);
                toast.success('Product updated successfully');
            } else {
                await api.post('/api/products', formData);
                toast.success('Product created successfully');
            }
            fetchProducts();
            handleCloseModal();
        } catch (err) {
            console.error(err);
            toast.error(err.response?.data?.message || 'Operation failed');
        }
    };

    const handleEdit = (product) => {
        setFormData({
            name: product.name,
            category: product.category || 'General',
            price: product.price,
            description: product.description,
            image: product.image || '',
            inStock: product.inStock
        });
        setCurrentProduct(product);
        setIsEditing(true);
        setShowModal(true);
    };

    const handleDelete = (id) => {
        confirmToast('Are you sure you want to delete this product?', async () => {
            try {
                await api.delete(`/api/products/${id}`);
                toast.success('Product deleted successfully');
                setProducts((prev) => prev.filter((p) => p._id !== id));
            } catch (err) {
                console.error(err);
                toast.error('Failed to delete product');
            }
        });
    };

    const handleCloseModal = () => {
        setFormData({
            name: '',
            category: 'General',
            price: '',
            description: '',
            image: '',
            inStock: true
        });
        setIsEditing(false);
        setCurrentProduct(null);
        setShowModal(false);
    };

    const categoryFilterOptions = [
        { value: 'All', label: 'All Categories' },
        ...categories.map((cat) => ({ value: cat.name, label: cat.name }))
    ];

    const categoryFormOptions = [
        { value: 'General', label: 'General' },
        ...categories.map((cat) => ({ value: cat.name, label: cat.name }))
    ];

    const filteredProducts = products.filter((product) => {
        const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || product.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const inStockCount = products.filter((p) => p.inStock).length;
    const outOfStockCount = products.length - inStockCount;

    if (loading) {
        return <div className="adm-loading"><div className="loader"></div></div>;
    }

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Shop Inventory</span>
                    <h1 className="adm-title">Products</h1>
                    <p className="adm-subtitle">Manage your catalog, pricing, images, and stock availability.</p>
                </div>
                <div className="adm-header-actions">
                    <button
                        type="button"
                        className="adm-btn-ghost"
                        onClick={() => navigate(`${ADMIN_PATH}/categories`)}
                    >
                        <Tag size={16} />
                        <span>Manage Categories</span>
                    </button>
                    <button
                        type="button"
                        className="adm-btn-primary"
                        onClick={() => setShowModal(true)}
                    >
                        <Plus size={18} />
                        <span>Add Product</span>
                    </button>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Package size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Total Products</span>
                        <strong className="adm-kpi-value tabular-nums">{products.length}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon ok"><CheckCircle2 size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">In Stock</span>
                        <strong className="adm-kpi-value tabular-nums">{inStockCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon bad"><AlertCircle size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Out of Stock</span>
                        <strong className="adm-kpi-value tabular-nums">{outOfStockCount}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Tag size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Categories</span>
                        <strong className="adm-kpi-value tabular-nums">{categories.length}</strong>
                    </div>
                </div>
            </section>

            <div className="adm-toolbar">
                <div className="adm-search">
                    <Search size={17} color="#d4a373" />
                    <input
                        type="text"
                        placeholder="Search products by name..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="adm-select-wrap">
                    <Select
                        options={categoryFilterOptions}
                        value={categoryFilterOptions.find((opt) => opt.value === categoryFilter)}
                        onChange={(selected) => setCategoryFilter(selected ? selected.value : 'All')}
                        styles={selectStyles}
                        menuPortalTarget={document.body}
                        isSearchable={false}
                        aria-label="Filter by category"
                    />
                </div>
            </div>

            {filteredProducts.length === 0 ? (
                <div className="adm-empty">
                    <Package size={36} color="#d4a373" />
                    <h3>No products found</h3>
                    <p>{searchTerm ? 'Try a different search term or category filter.' : 'Click "Add Product" to stock your store.'}</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Category</th>
                                <th>Price</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredProducts.map((product) => (
                                <tr key={product._id}>
                                    <td data-label="Image">
                                        <div className="adm-user-row">
                                            <ProductThumb src={product.image} alt={product.name} />
                                            <div className="adm-cell-stack">
                                                <strong>{product.name}</strong>
                                                <span>{product.description}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Category">
                                        <span className="adm-tag">{product.category}</span>
                                    </td>
                                    <td data-label="Price" className="adm-price tabular-nums">
                                        {Number(product.price).toFixed(2)} DZD
                                    </td>
                                    <td data-label="Status">
                                        <span className={`adm-pill ${product.inStock ? 'ok' : 'bad'}`}>
                                            {product.inStock ? 'In Stock' : 'Out of Stock'}
                                        </span>
                                    </td>
                                    <td data-label="Actions">
                                        <div className="adm-row-actions">
                                            <button
                                                type="button"
                                                className="adm-icon-btn"
                                                onClick={() => handleEdit(product)}
                                                title="Edit product"
                                            >
                                                <Edit2 size={16} />
                                            </button>
                                            <button
                                                type="button"
                                                className="adm-icon-btn bad"
                                                onClick={() => handleDelete(product._id)}
                                                title="Delete product"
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

            {showModal && (
                <div className="adm-modal-overlay" onClick={handleCloseModal}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <h3>{isEditing ? 'Edit Product' : 'Add New Product'}</h3>
                            <button type="button" className="adm-icon-btn" onClick={handleCloseModal} aria-label="Close modal">
                                <X size={18} />
                            </button>
                        </div>

                        <form className="adm-form" onSubmit={handleSubmit}>
                            <div className="adm-field">
                                <label>Product Name</label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="e.g. Organic Scalp Oil"
                                    required
                                />
                            </div>

                            <div className="adm-form-row">
                                <div className="adm-field">
                                    <label>Category</label>
                                    <Select
                                        options={categoryFormOptions}
                                        value={categoryFormOptions.find((opt) => opt.value === formData.category) || categoryFormOptions[0]}
                                        onChange={(selected) => setFormData((prev) => ({ ...prev, category: selected ? selected.value : 'General' }))}
                                        styles={selectStyles}
                                        menuPortalTarget={document.body}
                                        isSearchable={false}
                                    />
                                </div>
                                <div className="adm-field">
                                    <label>Price (DZD)</label>
                                    <input
                                        type="number"
                                        name="price"
                                        value={formData.price}
                                        onChange={handleChange}
                                        step="0.01"
                                        placeholder="0.00"
                                        required
                                    />
                                </div>
                            </div>

                            <div className="adm-field">
                                <label>Description</label>
                                <textarea
                                    name="description"
                                    value={formData.description}
                                    onChange={handleChange}
                                    rows="3"
                                    placeholder="Describe ingredients, benefits, and usage..."
                                    required
                                />
                            </div>

                            <div className="adm-field">
                                <label>Product Image</label>
                                <ImageUpload
                                    imageUrl={formData.image}
                                    onImageUpload={(url) => setFormData((prev) => ({ ...prev, image: url }))}
                                />
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                <label className="adm-switch">
                                    <input
                                        type="checkbox"
                                        name="inStock"
                                        checked={formData.inStock}
                                        onChange={handleChange}
                                    />
                                    <span className="adm-switch-track" />
                                </label>
                                <span style={{ fontSize: '0.9rem', color: 'var(--light)' }}>
                                    {formData.inStock ? 'Available in Stock' : 'Out of Stock'}
                                </span>
                            </div>

                            <div className="adm-modal-foot">
                                <button type="button" className="adm-btn-ghost" onClick={handleCloseModal}>Cancel</button>
                                <button type="submit" className="adm-btn-primary">
                                    {isEditing ? 'Update Product' : 'Create Product'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminProducts;
