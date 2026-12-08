import React, { useEffect, useState } from 'react';
import { collection, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';
import { ref, deleteObject } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { Link } from 'react-router-dom';
import {
    Plus,
    Trash2,
    Megaphone,
    Search,
    ExternalLink,
    Calendar,
    FileText,
    Eye,
    EyeOff,
} from 'lucide-react';
import './Admin.css';

const collectStoragePaths = (item) => {
    const paths = new Set();
    if (item.imageStoragePath) paths.add(item.imageStoragePath);
    if (item.storagePath) paths.add(item.storagePath);
    if (item.pdfStoragePath) paths.add(item.pdfStoragePath);
    if (Array.isArray(item.documents)) {
        item.documents.forEach((d) => {
            if (d?.storagePath) paths.add(d.storagePath);
        });
    }
    return [...paths];
};

const AdvertManager = () => {
    const [adverts, setAdverts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const fetchAdverts = async () => {
        setLoading(true);
        try {
            const snapshot = await getDocs(collection(db, 'adverts'));
            const items = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
            items.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
            setAdverts(items);
        } catch (error) {
            console.error('Error fetching adverts:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAdverts();
    }, []);

    const handleDelete = async (item) => {
        const pdfCount = item.documents?.length || (item.pdfUrl ? 1 : 0);
        const msg =
            pdfCount > 0
                ? `Delete advert "${item.title}" and its ${pdfCount} PDF(s)?`
                : `Delete advert "${item.title}"?`;
        if (!window.confirm(msg)) return;

        try {
            const paths = collectStoragePaths(item);
            await Promise.all(
                paths.map(async (path) => {
                    try {
                        await deleteObject(ref(storage, path));
                    } catch (storageErr) {
                        console.warn('Storage delete skipped:', path, storageErr.message);
                    }
                })
            );
            await deleteDoc(doc(db, 'adverts', item.id));
            fetchAdverts();
        } catch (error) {
            console.error('Error deleting advert:', error);
            alert('Failed to delete advert.');
        }
    };

    const toggleStatus = async (item) => {
        const next =
            item.status === 'draft' || item.status === 'closed' ? 'open' : 'closed';
        try {
            await updateDoc(doc(db, 'adverts', item.id), { status: next });
            fetchAdverts();
        } catch (error) {
            console.error('Error updating status:', error);
            alert('Failed to update status.');
        }
    };

    const formatDate = (timestamp) => {
        if (!timestamp) return '—';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        if (Number.isNaN(date.getTime())) return '—';
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const pdfCountFor = (item) =>
        Array.isArray(item.documents) && item.documents.length
            ? item.documents.length
            : item.pdfUrl
              ? 1
              : 0;

    const filtered = adverts.filter((ad) => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
            !q ||
            ad.title?.toLowerCase().includes(q) ||
            ad.description?.toLowerCase().includes(q) ||
            ad.category?.toLowerCase().includes(q) ||
            ad.reference?.toLowerCase().includes(q);
        const status = ad.status || 'open';
        const matchesStatus = statusFilter === 'all' || status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    if (loading) {
        return (
            <div className="admin-dashboard">
                <p>Loading adverts...</p>
            </div>
        );
    }

    return (
        <div className="admin-dashboard">
            <header
                className="admin-page-header"
                style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '1rem',
                }}
            >
                <div>
                    <p className="admin-eyebrow">Resources</p>
                    <h1>Adverts</h1>
                    <p className="admin-subtitle">
                        Publish tenders, vacancies, notices and commercial announcements with
                        PDF attachments.
                    </p>
                </div>
                <Link to="/admin/adverts/upload" className="admin-btn-primary">
                    <Plus size={16} /> Publish advert
                </Link>
            </header>

            <section className="admin-panel">
                <div
                    style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '1rem',
                        padding: '1rem 1.15rem',
                        borderBottom: '1px solid rgba(15, 41, 28, 0.06)',
                        background: '#fafbfa',
                        alignItems: 'center',
                    }}
                >
                    <div className="admin-search" style={{ flex: '1 1 240px', maxWidth: '360px' }}>
                        <Search size={16} />
                        <input
                            type="search"
                            placeholder="Search title, reference, category..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                        {[
                            { id: 'all', label: 'All' },
                            { id: 'open', label: 'Open' },
                            { id: 'closed', label: 'Closed' },
                            { id: 'draft', label: 'Draft' },
                        ].map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setStatusFilter(opt.id)}
                                className={`admin-segment ${statusFilter === opt.id ? 'active' : ''}`}
                                style={{
                                    padding: '0.4rem 0.75rem',
                                    borderRadius: '8px',
                                    border:
                                        statusFilter === opt.id
                                            ? '1px solid var(--color-primary)'
                                            : '1px solid rgba(15,41,28,0.1)',
                                    background:
                                        statusFilter === opt.id
                                            ? 'var(--color-primary)'
                                            : 'white',
                                    color:
                                        statusFilter === opt.id ? '#FFD700' : '#374151',
                                    fontSize: '0.8rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="admin-table-wrapper">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Advert</th>
                                <th>Category</th>
                                <th>PDFs</th>
                                <th>Status</th>
                                <th>Date</th>
                                <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan="6" className="empty-state">
                                        No adverts yet. Publish one to get started.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((item) => {
                                    const pdfs = pdfCountFor(item);
                                    const status = item.status || 'open';
                                    return (
                                        <tr key={item.id}>
                                            <td>
                                                <div className="table-entity">
                                                    {item.imageUrl ? (
                                                        <img
                                                            src={item.imageUrl}
                                                            alt=""
                                                            className="table-image"
                                                        />
                                                    ) : (
                                                        <div className="table-image table-image-placeholder">
                                                            <Megaphone size={18} />
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="table-title">
                                                            {item.title}
                                                        </div>
                                                        {item.reference ? (
                                                            <div
                                                                style={{
                                                                    fontSize: '0.75rem',
                                                                    color: '#9ca3af',
                                                                    marginTop: '0.15rem',
                                                                }}
                                                            >
                                                                {item.reference}
                                                            </div>
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <span className="table-chip">
                                                    {item.category || 'general'}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '0.35rem',
                                                        color: pdfs ? '#374151' : '#9ca3af',
                                                        fontSize: '0.85rem',
                                                    }}
                                                >
                                                    <FileText size={14} />
                                                    {pdfs}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    className="table-chip"
                                                    style={{
                                                        textTransform: 'capitalize',
                                                        background:
                                                            status === 'open'
                                                                ? 'rgba(0,107,63,0.1)'
                                                                : status === 'draft'
                                                                  ? 'rgba(107,114,128,0.12)'
                                                                  : 'rgba(220,38,38,0.1)',
                                                        color:
                                                            status === 'open'
                                                                ? 'var(--color-primary)'
                                                                : status === 'draft'
                                                                  ? '#6b7280'
                                                                  : '#dc2626',
                                                    }}
                                                >
                                                    {status}
                                                </span>
                                            </td>
                                            <td>
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        gap: '0.35rem',
                                                        color: '#6b7280',
                                                    }}
                                                >
                                                    <Calendar size={14} />
                                                    {formatDate(
                                                        item.publishedAt || item.createdAt
                                                    )}
                                                </span>
                                            </td>
                                            <td>
                                                <div className="table-actions">
                                                    <button
                                                        type="button"
                                                        onClick={() => toggleStatus(item)}
                                                        className="action-btn edit"
                                                        title={
                                                            status === 'open'
                                                                ? 'Mark closed'
                                                                : 'Mark open'
                                                        }
                                                    >
                                                        {status === 'open' ? (
                                                            <EyeOff size={18} />
                                                        ) : (
                                                            <Eye size={18} />
                                                        )}
                                                    </button>
                                                    {item.link ? (
                                                        <a
                                                            href={item.link}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="action-btn edit"
                                                            title="Open link"
                                                        >
                                                            <ExternalLink size={18} />
                                                        </a>
                                                    ) : null}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        className="action-btn delete"
                                                        title="Delete"
                                                    >
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="mobile-cards">
                    {filtered.length === 0 ? (
                        <div className="empty-state">No adverts yet. Publish one to get started.</div>
                    ) : (
                        filtered.map((item) => (
                            <div key={item.id} className="mobile-card">
                                <div className="mobile-card-header">
                                    {item.imageUrl ? (
                                        <img
                                            src={item.imageUrl}
                                            alt=""
                                            className="mobile-card-image"
                                        />
                                    ) : (
                                        <div
                                            className="mobile-card-image table-image-placeholder"
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                            }}
                                        >
                                            <Megaphone size={24} />
                                        </div>
                                    )}
                                    <div className="mobile-card-info">
                                        <div className="mobile-card-title">{item.title}</div>
                                        <div className="mobile-card-meta">
                                            {item.category || 'general'} ·{' '}
                                            {item.status || 'open'} · {pdfCountFor(item)} PDF
                                            {pdfCountFor(item) !== 1 ? 's' : ''}
                                        </div>
                                    </div>
                                </div>
                                <div className="mobile-card-footer">
                                    <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                                        {formatDate(item.publishedAt || item.createdAt)}
                                    </span>
                                    <div className="mobile-card-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(item)}
                                            className="action-btn delete"
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </section>
        </div>
    );
};

export default AdvertManager;
