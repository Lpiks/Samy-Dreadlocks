import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Helmet } from 'react-helmet-async';
import { ShoppingBag, Package, Trash2, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import ConsentCheckbox from '../components/ConsentCheckbox';
import './Checkout.css';

const CartThumb = ({ src, alt }) => {
    const [broken, setBroken] = useState(false);
    if (!src || broken) {
        return (
            <div className="checkout-thumb-fallback">
                <Package size={24} />
            </div>
        );
    }
    return (
        <img
            src={src}
            alt={alt}
            className="item-image"
            loading="lazy"
            onError={() => setBroken(true)}
        />
    );
};

const Checkout = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const [cartItems, setCartItems] = useState([]);
    const [formData, setFormData] = useState({
        customerName: '',
        phone: '',
        address: ''
    });
    const [loading, setLoading] = useState(false);
    const [consent, setConsent] = useState(false);

    useEffect(() => {
        const items = JSON.parse(localStorage.getItem('cartItems') || '[]');
        setCartItems(items);
    }, []);

    const calculateTotal = () =>
        cartItems.reduce((total, item) => total + item.price * item.quantity, 0);

    const handleChange = (e) => {
        setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (cartItems.length === 0) {
            toast.error(t('checkout.cartEmptyError'));
            return;
        }

        setLoading(true);
        try {
            const orderData = {
                ...formData,
                items: cartItems.map((item) => ({
                    product: item.product,
                    quantity: item.quantity
                })),
                totalAmount: calculateTotal()
            };

            await api.post('/api/orders', orderData);
            toast.success(t('checkout.orderSuccess'));
            localStorage.removeItem('cartItems');
            setCartItems([]);
            window.dispatchEvent(new Event('cartUpdated'));
            setTimeout(() => navigate('/'), 1800);
        } catch (err) {
            console.error('Checkout error:', err);
            toast.error(err.response?.data?.message || t('checkout.placeOrderError'));
        } finally {
            setLoading(false);
        }
    };

    const removeItem = (productId) => {
        const newItems = cartItems.filter((item) => item.product !== productId);
        setCartItems(newItems);
        localStorage.setItem('cartItems', JSON.stringify(newItems));
        window.dispatchEvent(new Event('cartUpdated'));
    };

    if (cartItems.length === 0) {
        return (
            <main className="editorial-page container">
                <div className="checkout-empty-card">
                    <span className="adm-kpi-icon" style={{ width: '56px', height: '56px', borderRadius: '16px' }}>
                        <ShoppingBag size={26} />
                    </span>
                    <h1 style={{ margin: 0, fontSize: '1.7rem' }}>{t('checkout.emptyCart')}</h1>
                    <p style={{ margin: 0, color: 'var(--muted)' }}>
                        Explore our organic oils, locking gels, and essentials.
                    </p>
                    <button type="button" className="btn-primary" onClick={() => navigate('/products')}>
                        {t('checkout.continueShopping')}
                    </button>
                </div>
            </main>
        );
    }

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>Checkout | Samy Locks</title>
                <meta name="robots" content="noindex, nofollow" />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('home.productsEyebrow')}</span>
                <h1>{t('checkout.title')}</h1>
            </header>

            <div className="checkout-content">
                <div className="checkout-summary">
                    <h2>{t('checkout.summary')}</h2>
                    <div className="checkout-items">
                        {cartItems.map((item) => (
                            <div key={item.product} className="checkout-item">
                                <CartThumb src={item.image} alt={item.name} />
                                <div className="item-details">
                                    <h3>{item.name}</h3>
                                    <p className="tabular-nums">{Number(item.price).toFixed(2)} DZD × {item.quantity}</p>
                                </div>
                                <div className="item-total tabular-nums">
                                    {(item.price * item.quantity).toFixed(2)} DZD
                                </div>
                                <button
                                    type="button"
                                    className="adm-icon-btn bad"
                                    onClick={() => removeItem(item.product)}
                                    aria-label="Remove item"
                                >
                                    <Trash2 size={15} />
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="checkout-total tabular-nums">
                        <span>{t('checkout.total')}:</span>
                        <span>{calculateTotal().toFixed(2)} DZD</span>
                    </div>
                </div>

                <div className="checkout-form-section">
                    <h2>{t('checkout.shippingDetails')}</h2>
                    <form onSubmit={handleSubmit} className="checkout-form">
                        <div className="form-group">
                            <label>{t('checkout.name')}</label>
                            <input
                                type="text"
                                name="customerName"
                                value={formData.customerName}
                                onChange={handleChange}
                                required
                                minLength="2"
                            />
                        </div>

                        <div className="form-group">
                            <label>{t('checkout.phone')}</label>
                            <input
                                type="tel"
                                name="phone"
                                value={formData.phone}
                                onChange={handleChange}
                                required
                                pattern="[0-9+\s-]{8,20}"
                                placeholder="0550 12 34 56"
                            />
                        </div>

                        <div className="form-group">
                            <label>{t('checkout.address')}</label>
                            <textarea
                                name="address"
                                value={formData.address}
                                onChange={handleChange}
                                required
                                rows="3"
                            />
                        </div>

                        <div className="cod-notice-box">
                            <Truck size={18} color="#d4a373" style={{ flexShrink: 0 }} />
                            <div>
                                <strong>{t('legal.codTitle')}</strong>
                                <span>{t('legal.codDesc')}</span>
                            </div>
                        </div>

                        <ConsentCheckbox checked={consent} onChange={setConsent} id="checkout-consent" />

                        <button type="submit" className="btn-place-order" disabled={loading}>
                            {loading ? t('checkout.processing') : t('checkout.placeOrder')}
                        </button>
                    </form>
                </div>
            </div>
        </main>
    );
};

export default Checkout;
