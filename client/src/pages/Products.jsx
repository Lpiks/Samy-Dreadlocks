import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ShoppingBag, Package } from 'lucide-react';
import { Helmet } from 'react-helmet-async';
import toast from 'react-hot-toast';
import api from '../utils/api';

const ProductCard = ({ product, onAddToCart }) => {
    const { t } = useTranslation();
    const [quantity, setQuantity] = useState(1);
    const [broken, setBroken] = useState(false);

    return (
        <article className="product-card-lux">
            <Link to={`/products/${product._id}`} className="product-card-media">
                {!product.image || broken ? (
                    <div className="client-media-fallback">
                        <Package size={32} />
                        <span>Samy Locks</span>
                    </div>
                ) : (
                    <img
                        src={product.image}
                        alt={product.name}
                        loading="lazy"
                        onError={() => setBroken(true)}
                    />
                )}
                {!product.inStock && (
                    <span className="product-stock-pill">{t('products.outOfStock')}</span>
                )}
            </Link>

            <div className="product-card-body">
                <span className="section-eyebrow" style={{ marginBottom: 0 }}>{product.category}</span>
                <h3>
                    <Link to={`/products/${product._id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {product.name}
                    </Link>
                </h3>
                <p>{product.description}</p>
                <div className="preview-card-meta tabular-nums" style={{ paddingTop: '0.45rem' }}>
                    <span>{Number(product.price).toFixed(2)} DZD</span>
                </div>

                <div className="product-qty-row">
                    {product.inStock && (
                        <div className="product-qty-box">
                            <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">-</button>
                            <input
                                type="number"
                                min="1"
                                value={quantity}
                                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                                className="tabular-nums"
                                aria-label="Quantity"
                            />
                            <button type="button" onClick={() => setQuantity((q) => q + 1)} aria-label="Increase quantity">+</button>
                        </div>
                    )}
                    <button
                        type="button"
                        className="product-add-btn"
                        disabled={!product.inStock}
                        onClick={() => {
                            onAddToCart(product, quantity);
                            setQuantity(1);
                        }}
                    >
                        <ShoppingBag size={15} />
                        <span>{product.inStock ? t('products.addToCart') : t('products.outOfStock')}</span>
                    </button>
                </div>
            </div>
        </article>
    );
};

const Products = () => {
    const { t } = useTranslation();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeCategory, setActiveCategory] = useState('All');

    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [productsRes, categoriesRes] = await Promise.allSettled([
                    api.get('/api/products'),
                    api.get('/api/categories')
                ]);
                if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value.data)) {
                    setProducts(productsRes.value.data);
                }
                if (categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value.data)) {
                    setCategories(categoriesRes.value.data);
                }
            } catch (err) {
                console.error('Failed to fetch initial data', err);
            } finally {
                setLoading(false);
            }
        };
        fetchInitialData();
    }, []);

    const addToCart = (product, quantity) => {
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

    const filteredProducts = activeCategory === 'All'
        ? products
        : products.filter((p) => p.category === activeCategory);

    const canonicalUrl = typeof window !== 'undefined' ? `${window.location.origin}/products` : '/products';

    if (loading) return <div className="route-loader"><div className="loader"></div></div>;

    return (
        <main className="editorial-page container">
            <Helmet>
                <title>{t('metadata.products.title')}</title>
                <meta name="description" content={t('metadata.products.description')} />
                <link rel="canonical" href={canonicalUrl} />
            </Helmet>

            <header className="page-header">
                <span className="section-eyebrow">{t('home.productsEyebrow')}</span>
                <h1>{t('products.title')}</h1>
                <p>{t('products.subtitle')}</p>
            </header>

            {categories.length > 0 && (
                <div className="adm-tabs" style={{ justifyContent: 'center', marginBottom: '2.25rem' }}>
                    <button
                        type="button"
                        className={`adm-tab ${activeCategory === 'All' ? 'active' : ''}`}
                        onClick={() => setActiveCategory('All')}
                    >
                        {t('products.allCategories')}
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat._id}
                            type="button"
                            className={`adm-tab ${activeCategory === cat.name ? 'active' : ''}`}
                            onClick={() => setActiveCategory(cat.name)}
                        >
                            {cat.name}
                        </button>
                    ))}
                </div>
            )}

            {filteredProducts.length === 0 ? (
                <div className="adm-empty">
                    <Package size={36} color="#d4a373" />
                    <p>{t('products.noProducts')}</p>
                </div>
            ) : (
                <div className="products-grid-clean">
                    {filteredProducts.map((product) => (
                        <ProductCard
                            key={product._id}
                            product={product}
                            onAddToCart={addToCart}
                        />
                    ))}
                </div>
            )}
        </main>
    );
};

export default Products;
