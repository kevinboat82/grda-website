import React, { useEffect, useState } from 'react';
import SEO from '../components/SEO';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import {
    Search,
    X,
    Megaphone,
    ExternalLink,
    Calendar,
    Tag,
    FileText,
    Download,
    Eye,
    Phone,
    Mail,
} from 'lucide-react';
import './Adverts.css';

const CATEGORIES = [
    { value: 'all', label: 'All' },
    { value: 'tender', label: 'Tenders' },
    { value: 'vacancy', label: 'Vacancies' },
    { value: 'notice', label: 'Notices' },
    { value: 'commercial', label: 'Commercial' },
    { value: 'general', label: 'General' },
];

const getDocuments = (ad) => {
    if (Array.isArray(ad.documents) && ad.documents.length) return ad.documents;
    if (ad.pdfUrl) {
        return [
            {
                fileUrl: ad.pdfUrl,
                fileName: ad.pdfFileName || 'Document.pdf',
            },
        ];
    }
    return [];
};

const Adverts = () => {
    const [adverts, setAdverts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [category, setCategory] = useState('all');
    const [viewer, setViewer] = useState(null);

    useEffect(() => {
        const fetchAdverts = async () => {
            try {
                const snapshot = await getDocs(collection(db, 'adverts'));
                const data = snapshot.docs
                    .map((d) => ({ id: d.id, ...d.data() }))
                    .filter((ad) => (ad.status || 'open') !== 'draft');
                data.sort((a, b) => {
                    const dateA =
                        a.createdAt?.toDate?.() ||
                        new Date(a.publishedAt || a.createdAt) ||
                        new Date(0);
                    const dateB =
                        b.createdAt?.toDate?.() ||
                        new Date(b.publishedAt || b.createdAt) ||
                        new Date(0);
                    return dateB - dateA;
                });
                setAdverts(data);
            } catch (error) {
                console.error('Error fetching adverts:', error);
            } finally {
                setLoading(false);
            }
        };
        fetchAdverts();
    }, []);

    useEffect(() => {
        if (!viewer) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') setViewer(null);
        };
        window.addEventListener('keydown', onKey);
        document.body.style.overflow = 'hidden';
        return () => {
            window.removeEventListener('keydown', onKey);
            document.body.style.overflow = '';
        };
    }, [viewer]);

    const formatDate = (timestamp) => {
        if (!timestamp) return 'Recent';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        if (Number.isNaN(date.getTime())) return 'Recent';
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
        });
    };

    const isClosed = (ad) => {
        if ((ad.status || 'open') === 'closed') return true;
        if (!ad.closesAt) return false;
        const close = new Date(ad.closesAt);
        if (Number.isNaN(close.getTime())) return false;
        const end = new Date(close);
        end.setHours(23, 59, 59, 999);
        return Date.now() > end.getTime();
    };

    const filtered = adverts.filter((ad) => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
            !q ||
            ad.title?.toLowerCase().includes(q) ||
            ad.description?.toLowerCase().includes(q) ||
            ad.reference?.toLowerCase().includes(q);
        const matchesCategory =
            category === 'all' || (ad.category || 'general') === category;
        return matchesSearch && matchesCategory;
    });

    if (loading) {
        return (
            <div className="adverts-loading">
                <div className="loading-spinner" />
                <p>Loading adverts...</p>
            </div>
        );
    }

    return (
        <div className="adverts-page">
            <SEO
                title="Adverts"
                description="Official advertisements, tenders, vacancies and notices from the Ghana Railway Development Authority."
                url="/adverts"
            />

            <div className="page-header adverts-header">
                <div className="container">
                    <h1>Adverts</h1>
                    <p>
                        Tenders, vacancies, notices and commercial announcements from GRDA.
                    </p>
                </div>
            </div>

            <section className="adverts-filters container">
                <div className="search-bar">
                    <Search size={20} className="search-icon" />
                    <input
                        type="search"
                        placeholder="Search adverts, references..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="search-input"
                    />
                    {searchQuery && (
                        <button
                            className="search-clear"
                            onClick={() => setSearchQuery('')}
                            type="button"
                        >
                            <X size={16} />
                        </button>
                    )}
                </div>

                <div className="adverts-chip-row">
                    {CATEGORIES.map((opt) => (
                        <button
                            key={opt.value}
                            type="button"
                            className={`adverts-chip ${category === opt.value ? 'active' : ''}`}
                            onClick={() => setCategory(opt.value)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </section>

            <section className="adverts-section container">
                <p className="adverts-count">
                    {filtered.length} advert{filtered.length !== 1 ? 's' : ''}
                </p>

                {filtered.length === 0 ? (
                    <div className="adverts-empty">
                        <div className="adverts-empty-icon">
                            <Megaphone size={28} />
                        </div>
                        <h3>No adverts found</h3>
                        <p>
                            {adverts.length === 0
                                ? 'Adverts will appear here once published by the admin team.'
                                : 'Try adjusting your search or filters.'}
                        </p>
                    </div>
                ) : (
                    <div className="adverts-grid">
                        {filtered.map((ad) => {
                            const docs = getDocuments(ad);
                            const closed = isClosed(ad);
                            return (
                                <article
                                    key={ad.id}
                                    className={`advert-card ${closed ? 'advert-card--closed' : ''}`}
                                >
                                    {ad.imageUrl ? (
                                        <div className="advert-card-media">
                                            <img src={ad.imageUrl} alt={ad.title} />
                                        </div>
                                    ) : (
                                        <div className="advert-card-media advert-card-media--placeholder">
                                            {docs.length ? (
                                                <FileText size={36} />
                                            ) : (
                                                <Megaphone size={36} />
                                            )}
                                        </div>
                                    )}
                                    <div className="advert-card-body">
                                        <div className="advert-card-meta">
                                            <span className="advert-category">
                                                <Tag size={12} />
                                                {(ad.category || 'general').replace(/^\w/, (c) =>
                                                    c.toUpperCase()
                                                )}
                                            </span>
                                            {closed ? (
                                                <span className="advert-status advert-status--closed">
                                                    Closed
                                                </span>
                                            ) : (
                                                <span className="advert-status advert-status--open">
                                                    Open
                                                </span>
                                            )}
                                            <span className="advert-date">
                                                <Calendar size={12} />
                                                {formatDate(ad.publishedAt || ad.createdAt)}
                                            </span>
                                        </div>

                                        {ad.reference ? (
                                            <div className="advert-reference">{ad.reference}</div>
                                        ) : null}

                                        <h2>{ad.title}</h2>
                                        {ad.description && <p>{ad.description}</p>}

                                        {ad.closesAt ? (
                                            <div className="advert-deadline">
                                                Deadline: {formatDate(ad.closesAt)}
                                            </div>
                                        ) : null}

                                        {docs.length > 0 && (
                                            <div className="advert-docs">
                                                {docs.map((doc, idx) => (
                                                    <div
                                                        key={`${ad.id}-doc-${idx}`}
                                                        className="advert-doc-row"
                                                    >
                                                        <FileText size={15} />
                                                        <span className="advert-doc-name">
                                                            {doc.fileName || `Document ${idx + 1}`}
                                                        </span>
                                                        <button
                                                            type="button"
                                                            className="advert-doc-btn"
                                                            onClick={() =>
                                                                setViewer({
                                                                    title: ad.title,
                                                                    fileUrl: doc.fileUrl,
                                                                    fileName: doc.fileName,
                                                                })
                                                            }
                                                            title="View PDF"
                                                        >
                                                            <Eye size={15} />
                                                        </button>
                                                        <a
                                                            href={doc.fileUrl}
                                                            download={doc.fileName || true}
                                                            target="_blank"
                                                            rel="noopener noreferrer"
                                                            className="advert-doc-btn"
                                                            title="Download PDF"
                                                        >
                                                            <Download size={15} />
                                                        </a>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        <div className="advert-card-actions">
                                            {ad.link ? (
                                                <a
                                                    href={ad.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="advert-btn advert-btn-primary"
                                                >
                                                    Learn more <ExternalLink size={15} />
                                                </a>
                                            ) : null}
                                            {ad.contactEmail ? (
                                                <a
                                                    href={`mailto:${ad.contactEmail}`}
                                                    className="advert-btn advert-btn-secondary"
                                                >
                                                    <Mail size={14} />
                                                    Email
                                                </a>
                                            ) : null}
                                            {ad.contactPhone ? (
                                                <a
                                                    href={`tel:${ad.contactPhone}`}
                                                    className="advert-btn advert-btn-secondary"
                                                >
                                                    <Phone size={14} />
                                                    Call
                                                </a>
                                            ) : null}
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {viewer && (
                <div
                    className="advert-viewer-overlay"
                    onClick={() => setViewer(null)}
                    role="presentation"
                >
                    <div
                        className="advert-viewer"
                        onClick={(e) => e.stopPropagation()}
                        role="dialog"
                        aria-modal="true"
                        aria-label={viewer.title}
                    >
                        <div className="advert-viewer-header">
                            <h3>{viewer.title}</h3>
                            <div className="advert-viewer-actions">
                                <a
                                    href={viewer.fileUrl}
                                    download={viewer.fileName || true}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title="Download"
                                >
                                    <Download size={18} />
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setViewer(null)}
                                    title="Close"
                                    aria-label="Close"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                        </div>
                        <div className="advert-viewer-body">
                            <iframe src={viewer.fileUrl} title={viewer.title} />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Adverts;
