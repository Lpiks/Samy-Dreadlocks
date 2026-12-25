import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Check, X, Eye, Package, Clock, TrendingUp, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';

const AdminOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [dateFilter, setDateFilter] = useState(null);
    const [statusFilter, setStatusFilter] = useState('all');

    const fetchOrders = async () => {
        try {
            const res = await api.get('/api/orders');
            setOrders(Array.isArray(res.data) ? res.data : []);
        } catch (err) {
            console.error('Error fetching orders:', err);
            toast.error('Failed to load orders');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders();
    }, []);

    const updateStatus = async (e, orderId, newStatus) => {
        if (e) e.stopPropagation();
        try {
            await api.put(`/api/orders/${orderId}/status`, { status: newStatus });
            setOrders((prev) => prev.map((o) => (o._id === orderId ? { ...o, status: newStatus } : o)));
            if (selectedOrder && selectedOrder._id === orderId) {
                setSelectedOrder((prev) => ({ ...prev, status: newStatus }));
            }
            toast.success(`Order updated to ${newStatus}`);
        } catch (err) {
            console.error('Error updating order:', err);
            toast.error('Failed to update status');
        }
    };

    const filteredOrders = orders.filter((order) => {
        const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
        if (!dateFilter) return matchesStatus;
        const orderDate = new Date(order.createdAt);
        const matchesDate =
            orderDate.getFullYear() === dateFilter.getFullYear() &&
            orderDate.getMonth() === dateFilter.getMonth() &&
            orderDate.getDate() === dateFilter.getDate();
        return matchesStatus && matchesDate;
    });

    const totalOrders = filteredOrders.length;
    const pendingOrders = filteredOrders.filter((o) => o.status === 'pending').length;
    const deliveredOrders = filteredOrders.filter((o) => o.status === 'delivered').length;
    const currentRevenue = filteredOrders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">E-Commerce Fulfillment</span>
                    <h1 className="adm-title">Orders</h1>
                    <p className="adm-subtitle">Track customer orders, confirm deliveries, and review revenue.</p>
                </div>
            </header>

            <section className="adm-kpi-strip">
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><Package size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Orders</span>
                        <strong className="adm-kpi-value tabular-nums">{totalOrders}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon warn"><Clock size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Pending</span>
                        <strong className="adm-kpi-value tabular-nums">{pendingOrders}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon ok"><Truck size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Delivered</span>
                        <strong className="adm-kpi-value tabular-nums">{deliveredOrders}</strong>
                    </div>
                </div>
                <div className="adm-kpi-card">
                    <span className="adm-kpi-icon"><TrendingUp size={18} /></span>
                    <div className="adm-kpi-body">
                        <span className="adm-kpi-label">Revenue</span>
                        <strong className="adm-kpi-value tabular-nums">{currentRevenue.toFixed(0)} DZD</strong>
                    </div>
                </div>
            </section>

            <div className="adm-toolbar">
                <div className="adm-tabs">
                    {['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((s) => (
                        <button
                            key={s}
                            type="button"
                            className={`adm-tab ${statusFilter === s ? 'active' : ''}`}
                            style={{ textTransform: 'capitalize' }}
                            onClick={() => setStatusFilter(s)}
                        >
                            {s}
                        </button>
                    ))}
                </div>
                <div style={{ marginLeft: 'auto' }}>
                    <DatePicker
                        selected={dateFilter}
                        onChange={(date) => setDateFilter(date)}
                        dateFormat="dd/MM/yyyy"
                        className="adm-date-input"
                        placeholderText="Filter by date..."
                        isClearable
                    />
                </div>
            </div>

            {filteredOrders.length === 0 ? (
                <div className="adm-empty">
                    <Package size={36} color="#d4a373" />
                    <h3>No orders found</h3>
                    <p>Orders matching your filters will show up here.</p>
                </div>
            ) : (
                <div className="adm-table-card">
                    <table className="adm-table">
                        <thead>
                            <tr>
                                <th>Customer</th>
                                <th>Items</th>
                                <th>Date</th>
                                <th>Total</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredOrders.map((order) => (
                                <tr key={order._id} className="clickable" onClick={() => setSelectedOrder(order)}>
                                    <td data-label="Customer">
                                        <div className="adm-user-row">
                                            <span className="adm-avatar">{(order.customerName || 'C').charAt(0).toUpperCase()}</span>
                                            <div className="adm-cell-stack">
                                                <strong>{order.customerName}</strong>
                                                <span className="tabular-nums">{order.phone}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td data-label="Items">
                                        <span className="adm-tag tabular-nums">
                                            {order.items?.length || 0} item(s)
                                        </span>
                                    </td>
                                    <td data-label="Date" className="tabular-nums">
                                        {new Date(order.createdAt).toLocaleDateString()}
                                    </td>
                                    <td data-label="Total" className="adm-price tabular-nums">
                                        {Number(order.totalAmount || 0).toFixed(2)} DZD
                                    </td>
                                    <td data-label="Status">
                                        <span className={`adm-pill ${order.status}`}>{order.status}</span>
                                    </td>
                                    <td data-label="Actions">
                                        <div className="adm-row-actions">
                                            {order.status === 'pending' && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="adm-icon-btn ok"
                                                        onClick={(e) => updateStatus(e, order._id, 'confirmed')}
                                                        title="Confirm Order"
                                                    >
                                                        <Check size={16} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="adm-icon-btn bad"
                                                        onClick={(e) => updateStatus(e, order._id, 'cancelled')}
                                                        title="Cancel Order"
                                                    >
                                                        <X size={16} />
                                                    </button>
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                className="adm-icon-btn"
                                                onClick={(e) => { e.stopPropagation(); setSelectedOrder(order); }}
                                                title="View Details"
                                            >
                                                <Eye size={16} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedOrder && (
                <div className="adm-modal-overlay" onClick={() => setSelectedOrder(null)}>
                    <div className="adm-modal wide" onClick={(e) => e.stopPropagation()}>
                        <div className="adm-modal-head">
                            <div>
                                <h3>Order #{selectedOrder._id.slice(-6).toUpperCase()}</h3>
                                <span style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
                                    {new Date(selectedOrder.createdAt).toLocaleString()}
                                </span>
                            </div>
                            <button type="button" className="adm-icon-btn" onClick={() => setSelectedOrder(null)}>
                                <X size={18} />
                            </button>
                        </div>

                        <div className="adm-detail-grid" style={{ marginBottom: '1rem' }}>
                            <div className="adm-detail-box">
                                <span>Customer</span>
                                <strong>{selectedOrder.customerName}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Phone</span>
                                <strong className="tabular-nums">{selectedOrder.phone}</strong>
                            </div>
                            <div className="adm-detail-box">
                                <span>Status</span>
                                <span className={`adm-pill ${selectedOrder.status}`}>{selectedOrder.status}</span>
                            </div>
                            <div className="adm-detail-box">
                                <span>Total</span>
                                <strong className="adm-price tabular-nums">{Number(selectedOrder.totalAmount || 0).toFixed(2)} DZD</strong>
                            </div>
                            <div className="adm-detail-box full">
                                <span>Shipping Address</span>
                                <strong style={{ fontWeight: 400, color: 'var(--muted)' }}>{selectedOrder.address}</strong>
                            </div>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginBottom: '1rem' }}>
                            {(selectedOrder.items || []).map((item, idx) => (
                                <div key={idx} className="adm-detail-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                                    <div>
                                        <strong>{item.product?.name || 'Product unavailable'}</strong>
                                        <span style={{ textTransform: 'none', letterSpacing: 0 }}>
                                            {Number(item.product?.price || 0).toFixed(2)} DZD × {item.quantity}
                                        </span>
                                    </div>
                                    <strong className="adm-price tabular-nums">
                                        {(Number(item.product?.price || 0) * item.quantity).toFixed(2)} DZD
                                    </strong>
                                </div>
                            ))}
                        </div>

                        <div className="adm-modal-foot">
                            {['confirmed', 'shipped', 'delivered', 'cancelled'].map((next) =>
                                selectedOrder.status !== next ? (
                                    <button
                                        key={next}
                                        type="button"
                                        className={next === 'cancelled' ? 'adm-btn-danger' : 'adm-btn-ghost'}
                                        style={{ textTransform: 'capitalize' }}
                                        onClick={(e) => updateStatus(e, selectedOrder._id, next)}
                                    >
                                        Mark {next}
                                    </button>
                                ) : null
                            )}
                            <button type="button" className="adm-btn-primary" onClick={() => setSelectedOrder(null)}>
                                Done
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminOrders;
