import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, CheckCircle2, ShoppingBag, Truck, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

const ProductDetail = () => {
    const { id } = useParams();
    const { t } = useTranslation();
    const [product, setProduct] = useState(null);
    const [related, setRelated] = useState([]);
    const [quantity, setQuantity] = useState(1);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchProduct = async () => {
            setLoading(true);
            try {
                const [prodRes, allRes] = await Promise.all([
                    api.get(`/api/products/${id}`),
                    api.get('/api/products')
                ]);
                setProduct(prodRes.data);
                const others = (allRes.data || [])
                    .filter((p) => p._id !== id)
                    .slice(0, 3);
                setRelated(others);
            } catch (err) {
                console.error('Failed to load product', err);
                setProduct(null);
            } finally {
                setLoading(false);
            }
        };
        fetchProduct();
    }, [id]);

    const handleAddToCart = () => {
        if (!product || !product.inStock) return;
        const currentCart = JSON.parse(localStorage.getItem('cartItems') || '[]');
        const idx = currentCart.findIndex((item) => item.product === product._id);
        if (idx > -1) {
            currentCart[idx].quantity += quantity;
        } else {
            currentCart.push({
                product: product._id,
                name: product.name,
                price: product.price,
                quantity,
                image: product.image
            });
        }
        localStorage.setItem('cartItems', JSON.stringify(currentCart));
        window.dispatchEvent(new Event('cartUpdated'));
        toast.success(`${product.name} ${t('products.added')}`);
    };

    if (loading) {
        return <div className="route-loader"><div className="loader"></div></div>;
    }

    if (!product) {
        return (
            <main className="editorial-page container" style={{ textAlign: 'center' }}>
                <h1>{t('detail.notFound')}</h1>
                <Link to="/products" className="btn-primary" style={{ marginTop: '1rem', display: 'inline-block' }}>
                    {t('detail.backToProducts')}
                </Link>
            </main>
        );
    }

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{product.name} | Samy Locks</title>
                <meta name="description" content={product.description} />
            </Helmet>

            <Link to="/products" className="back-link">
                <ArrowLeft size={16} /> {t('detail.backToProducts')}
            </Link>

            <section className="detail-layout">
                <div className="detail-media">
                    <img
                        src={product.image || 'https://via.placeholder.com/600x600?text=Samy+Locks'}
                        alt={product.name}
                    />
                </div>

                <div className="detail-body">
                    <span className="section-eyebrow" style={{ marginBottom: 0 }}>{product.category}</span>
                    <h1 style={{ margin: 0, fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>{product.name}</h1>
                    <div className="detail-price tabular-nums">{Number(product.price).toFixed(2)} DZD</div>
                    <span className={`status-pill ${product.inStock ? 'confirmed' : 'cancelled'}`} style={{ width: 'fit-content' }}>
                        {product.inStock ? t('home.inStock') : t('products.outOfStock')}
                    </span>
                    <p style={{ color: 'var(--muted)', lineHeight: 1.75 }}>{product.description}</p>

                    <ul className="detail-highlights">
                        <li><CheckCircle2 size={17} color="#d4a373" /> {t('detail.productTip1')}</li>
                        <li><Truck size={17} color="#d4a373" /> {t('detail.productTip2')}</li>
                        <li><ShieldCheck size={17} color="#d4a373" /> {t('detail.productTip3')}</li>
                    </ul>

                    {product.inStock && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', marginTop: '0.75rem' }}>
                            <div className="quantity-selector" style={{ margin: 0 }}>
                                <button type="button" className="qty-btn" onClick={() => setQuantity((q) => Math.max(1, q - 1))}>-</button>
                                <input
                                    type="number"
                                    min="1"
                                    value={quantity}
                                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                    className="qty-input tabular-nums"
                                />
                                <button type="button" className="qty-btn" onClick={() => setQuantity((q) => q + 1)}>+</button>
                            </div>
                            <button type="button" className="btn-primary" onClick={handleAddToCart} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                                <ShoppingBag size={18} /> {t('products.addToCart')}
                            </button>
                        </div>
                    )}
                </div>
            </section>

            {related.length > 0 && (
                <section className="editorial-section">
                    <div className="section-header-row">
                        <h2>{t('detail.relatedProducts')}</h2>
                    </div>
                    <div className="preview-grid-4">
                        {related.map((item) => (
                            <Link key={item._id} to={`/products/${item._id}`} className="preview-card">
                                <div className="preview-card-media">
                                    <img src={item.image || 'https://via.placeholder.com/400x300?text=Samy+Locks'} alt={item.name} loading="lazy" />
                                </div>
                                <div className="preview-card-body">
                                    <h3>{item.name}</h3>
                                    <div className="preview-card-meta tabular-nums">
                                        <span>{Number(item.price).toFixed(2)} DZD</span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </main>
    );
};

export default ProductDetail;
