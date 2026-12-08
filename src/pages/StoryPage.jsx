
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, collection, getDocs } from 'firebase/firestore';
import SEO from '../components/SEO';
import { db } from '../firebase';
import { ArrowLeft, Calendar, Clock, ChevronRight, Archive, X, FileText, Download, ExternalLink } from 'lucide-react';
import { archiveStories, getArchiveMonths } from '../data/archiveStories';
import { sortStories } from '../utils/sortStories';
import './StoryDetail.css';

import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';

// Configure PDF worker
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const StoryPage = () => {
    const { id } = useParams();

    const [story, setStory] = useState(null);
    const [recentPosts, setRecentPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedImage, setSelectedImage] = useState(null);

    // PDF State
    const [numPages, setNumPages] = useState(null);
    const [pageNumber, setPageNumber] = useState(1);

    // Check if this is an archive story
    const isArchive = id?.startsWith('archive-');

    function onDocumentLoadSuccess({ numPages }) {
        setNumPages(numPages);
    }

    const changePage = (offset) => {
        setPageNumber(prevPageNumber => prevPageNumber + offset);
    };

    const previousPage = () => changePage(-1);
    const nextPage = () => changePage(1);

    useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch recent posts (pinned first, then newest)
                const storiesRef = collection(db, "stories");
                const querySnapshot = await getDocs(storiesRef);
                const recentData = sortStories(
                    querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
                ).slice(0, 5);
                setRecentPosts(recentData);

                // Fetch current story
                if (isArchive) {
                    // Find in archive stories
                    const archiveStory = archiveStories.find(s => s.id === id);
                    if (archiveStory) {
                        setStory({
                            ...archiveStory,
                            createdAt: new Date(archiveStory.date)
                        });
                    } else {
                        setError("Story not found");
                    }
                } else {
                    // Fetch from Firebase
                    const storyDoc = await getDoc(doc(db, "stories", id));
                    if (storyDoc.exists()) {
                        setStory({ id: storyDoc.id, ...storyDoc.data() });
                    } else {
                        setError("Story not found");
                    }
                }
            } catch (err) {
                console.error("Error fetching story:", err);
                setError("Failed to load story");
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [id, isArchive]);


    // Format the date
    const formatDate = (timestamp) => {
        if (!timestamp) return null;
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric'
        });
    };

    // Format short date for sidebar
    const formatShortDate = (timestamp) => {
        if (!timestamp) return 'Recent';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
    };

    // Render content (HTML or plain text)
    const renderContent = (contentData, contentType) => {
        // PDF content
        if (contentType === 'pdf' && contentData) {
            return (
                <div className="pdf-viewer-container">
                    <div className="pdf-viewer-header">
                        <FileText size={20} />
                        <span>PDF Document</span>
                    </div>

                    <div className="pdf-document-wrapper">
                        <Document
                            file={contentData}
                            onLoadSuccess={onDocumentLoadSuccess}
                            onLoadError={(error) => console.error('Error loading PDF:', error)}
                            className="pdf-document"
                        >
                            <Page
                                pageNumber={pageNumber}
                                renderTextLayer={false}
                                renderAnnotationLayer={false}
                                className="pdf-page"
                                width={Math.min(window.innerWidth * 0.9, 800)} // Responsive width
                            />
                        </Document>
                    </div>

                    {numPages && (
                        <div className="pdf-controls">
                            <button
                                type="button"
                                disabled={pageNumber <= 1}
                                onClick={previousPage}
                                className="btn btn-outline btn-sm"
                            >
                                Previous
                            </button>
                            <p>
                                Page {pageNumber} of {numPages}
                            </p>
                            <button
                                type="button"
                                disabled={pageNumber >= numPages}
                                onClick={nextPage}
                                className="btn btn-outline btn-sm"
                            >
                                Next
                            </button>
                        </div>
                    )}
                </div>
            );

        }

        // Text content
        const content = contentData;
        if (!content) return <p className="no-content">Full story content coming soon.</p>;

        // Check if content contains HTML tags (including links)
        const hasHTML = /<\/?(p|div|h[1-6]|ul|ol|li|blockquote|b|i|em|strong|br|a|span)[\s>]/i.test(content);

        if (hasHTML) {
            return (
                <div
                    className="story-body-html"
                    dangerouslySetInnerHTML={{ __html: content.replace(/\n/g, '<br />') }}
                />
            );
        }

        // Fallback for plain text
        return content.split('\n\n').map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
        ));
    };

    // Get archive months for sidebar
    const archiveMonths = getArchiveMonths();

    if (loading) {
        return (
            <div className="story-detail-loading">
                <div className="loading-spinner"></div>
                <p>Loading story...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="story-detail-error">
                <h2>{error}</h2>
                <Link to="/" className="btn btn-primary">Return Home</Link>
            </div>
        );
    }

    return (
        <div className="story-detail-page">
            <SEO
                title={story.title}
                description={story.excerpt || story.content?.substring(0, 160)}
                image={story.image}
                url={`/stories/${id}`}
                type="article"
            />
            {/* Navigation Bar */}
            <div
                className="story-hero"
                style={{ backgroundImage: `url('${story.image}')` }}
            >
                <div className="story-hero-overlay">
                    <div className="container">
                        <Link to="/media" className="back-link">
                            <ArrowLeft size={20} />
                            Back to Blog
                        </Link>
                        <h1>{story.title}</h1>
                        {story.createdAt && (
                            <div className="story-meta">
                                <Calendar size={16} />
                                <span>{formatDate(story.createdAt)}</span>
                                {story.category && (
                                    <span className="story-category">{story.category}</span>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Two-Column Layout */}
            <div className="container">
                <div className="story-layout">
                    {/* Main Content */}
                    <div className="story-content">
                        {/* Lead paragraph / description */}
                        <p className="story-lead">{story.description}</p>

                        {/* Full content — text write-up, or legacy PDF-only stories */}
                        <div className="story-body">
                            {story.contentType === 'pdf' && story.pdfUrl && !story.content?.trim()
                                ? renderContent(story.pdfUrl, 'pdf')
                                : renderContent(story.content, 'text')}
                        </div>

                        {/* PDF attachment — view or download */}
                        {story.pdfUrl && (story.content?.trim() || story.contentType !== 'pdf') && (
                            <div className="story-pdf-attachment">
                                <div className="story-pdf-icon">
                                    <FileText size={28} />
                                </div>
                                <div className="story-pdf-info">
                                    <h3>Attached document</h3>
                                    <p>{story.pdfFileName || 'PDF document'}</p>
                                </div>
                                <div className="story-pdf-actions">
                                    <a
                                        href={story.pdfUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-primary story-pdf-btn"
                                    >
                                        <ExternalLink size={16} />
                                        View PDF
                                    </a>
                                    <a
                                        href={story.pdfUrl}
                                        download={story.pdfFileName || 'document.pdf'}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="btn btn-outline story-pdf-btn"
                                    >
                                        <Download size={16} />
                                        Download
                                    </a>
                                </div>
                            </div>
                        )}

                        {/* External link if provided */}
                        {story.link && (
                            <div className="story-cta">
                                <a href={story.link} className="btn btn-primary">
                                    {story.linkText || 'Learn More'}
                                </a>
                            </div>
                        )}

                        {/* Story Gallery */}
                        {story.gallery && story.gallery.length > 0 && (
                            <div className="story-gallery-section">
                                <h3>Photo Gallery</h3>
                                <div className="story-gallery-grid">
                                    {story.gallery.map((item, index) => {
                                        const url = typeof item === 'string' ? item : item.url;
                                        const type = typeof item === 'string'
                                            ? (url.match(/\.(mp4|webm|ogg)(\?.*)?$/i) ? 'video' : 'image')
                                            : item.type;

                                        return (
                                            <div
                                                key={index}
                                                className="story-gallery-item"
                                                onClick={() => setSelectedImage({ url, type })}
                                            >
                                                {type === 'video' ? (
                                                    <div className="video-thumbnail-wrapper">
                                                        <video src={url} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                        <div className="play-icon-overlay">▶</div>
                                                    </div>
                                                ) : (
                                                    <img src={url} alt={`Gallery ${index + 1}`} />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {/* Back to stories */}
                        <div className="story-footer">
                            <Link to="/media" className="btn btn-outline">
                                <ArrowLeft size={18} />
                                Back to Blog
                            </Link>
                        </div>
                    </div>

                    {/* Sidebar */}
                    <aside className="story-sidebar">
                        {/* Recent Posts Widget */}
                        <div className="sidebar-widget">
                            <h3 className="widget-title">
                                <Clock size={18} />
                                Recent Posts
                            </h3>
                            <ul className="recent-posts-list">
                                {recentPosts.length > 0 ? (
                                    recentPosts.map(post => (
                                        <li key={post.id} className="recent-post-item">
                                            <Link to={`/stories/${post.id}`}>
                                                <div className="recent-post-image">
                                                    <img src={post.image} alt={post.title} />
                                                </div>
                                                <div className="recent-post-info">
                                                    <span className="recent-post-title">{post.title}</span>
                                                    <span className="recent-post-date">{formatShortDate(post.createdAt)}</span>
                                                </div>
                                            </Link>
                                        </li>
                                    ))
                                ) : (
                                    <li className="no-posts">No recent posts</li>
                                )}
                            </ul>
                        </div>

                        {/* Archives Widget */}
                        <div className="sidebar-widget">
                            <h3 className="widget-title">
                                <Archive size={18} />
                                Archives
                            </h3>
                            <ul className="archives-list">
                                {archiveMonths.map((month, idx) => (
                                    <li key={idx} className="archive-item">
                                        <Link to={`/media?archive=${month.label.replace(' ', '-')}`}>
                                            <ChevronRight size={14} />
                                            <span className="archive-month">{month.label}</span>
                                            <span className="archive-count">({month.count})</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Archive Stories Preview */}
                        <div className="sidebar-widget">
                            <h3 className="widget-title">Past Stories</h3>
                            <ul className="archive-stories-list">
                                {archiveStories.slice(0, 5).map(story => (
                                    <li key={story.id}>
                                        <Link to={`/stories/${story.id}`}>
                                            <span className="archive-story-title">{story.title}</span>
                                            <span className="archive-story-date">{formatShortDate(new Date(story.date))}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </aside>
                </div>
            </div>

            {/* Lightbox Modal */}
            {selectedImage && (
                <div className="lightbox-overlay" onClick={() => setSelectedImage(null)}>
                    <button className="lightbox-close" onClick={() => setSelectedImage(null)}>
                        <X size={32} />
                    </button>
                    <div className="lightbox-content" onClick={e => e.stopPropagation()}>
                        {selectedImage.type === 'video' ? (
                            <video src={selectedImage.url} controls autoPlay style={{ maxWidth: '90vw', maxHeight: '90vh' }} />
                        ) : (
                            <img src={selectedImage.url || selectedImage} alt="Full size" />
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default StoryPage;
