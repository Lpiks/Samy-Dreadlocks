import React, { useState, useEffect } from 'react';
import { Plus, Trash2, X, Image as ImageIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../utils/api';
import ImageUpload from '../../components/ImageUpload';
import confirmToast from '../../utils/confirmToast';

const AdminGallery = () => {
    const [images, setImages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showModal, setShowModal] = useState(false);
    const [newImageUrl, setNewImageUrl] = useState('');

    useEffect(() => {
        const fetchImages = async () => {
            try {
                const res = await api.get('/api/gallery');
                setImages(Array.isArray(res.data) ? res.data : []);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load gallery images');
            } finally {
                setLoading(false);
            }
        };
        fetchImages();
    }, []);

    const handleDelete = (id) => {
        confirmToast('Are you sure you want to delete this image?', async () => {
            try {
                await api.delete(`/api/gallery/${id}`);
                setImages((prev) => prev.filter((img) => img._id !== id));
                toast.success('Image deleted');
            } catch (err) {
                console.error(err);
                toast.error('Failed to delete image');
            }
        });
    };

    const handleAddImage = async (e) => {
        e.preventDefault();
        if (!newImageUrl) {
            toast.error('Please upload an image first');
            return;
        }
        try {
            const res = await api.post('/api/gallery', { imageUrl: newImageUrl });
            setImages((prev) => [res.data, ...prev]);
            toast.success('Image added to gallery');
            setNewImageUrl('');
            setShowModal(false);
        } catch (err) {
            console.error(err);
            toast.error('Failed to add image');
        }
    };

    if (loading) return <div className="adm-loading"><div className="loader"></div></div>;

    return (
        <div className="adm-page">
            <header className="adm-header">
                <div>
                    <span className="adm-eyebrow">Studio Portfolio</span>
                    <h1 className="adm-title">Gallery</h1>
                    <p className="adm-subtitle">Upload and curate your latest transformations ({images.length} photos).</p>
                </div>
                <div className="adm-header-actions">
                    <button type="button" className="adm-btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={18} /> Add Image
                    </button>
                </div>
            </header>

            {images.length === 0 ? (
                <div className="adm-empty">
                    <ImageIcon size={40} color="#d4a373" />
                    <h3>No images in gallery yet</h3>
                    <p>Click "Add Image" to start building your portfolio.</p>
                </div>
            ) : (
                <div className="adm-gallery-grid">
                    {images.map((img) => (
                        <div key={img._id} className="adm-gallery-tile">
                            <img src={img.imageUrl} alt="Gallery item" loading="lazy" />
                            <button
                                type="button"
                                className="adm-gallery-del"
                                onClick={() => handleDelete(img._id)}
                                title="Delete image"
                                aria-label="Delete image"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {showModal && (
                <div className="adm-modal-overlay" onClick={() => { setNewImageUrl(''); setShowModal(false); }}>
                    <div className="adm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
                        <div className="adm-modal-head">
                            <h3>Add New Image</h3>
                            <button type="button" className="adm-icon-btn" onClick={() => { setNewImageUrl(''); setShowModal(false); }}>
                                <X size={18} />
                            </button>
                        </div>
                        <form onSubmit={handleAddImage} className="adm-form">
                            <div className="adm-field">
                                <label>Upload Image</label>
                                <ImageUpload imageUrl={newImageUrl} onImageUpload={setNewImageUrl} />
                            </div>
                            <div className="adm-modal-foot">
                                <button type="button" className="adm-btn-ghost" onClick={() => { setNewImageUrl(''); setShowModal(false); }}>
                                    Cancel
                                </button>
                                <button type="submit" className="adm-btn-primary">Add to Gallery</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminGallery;
