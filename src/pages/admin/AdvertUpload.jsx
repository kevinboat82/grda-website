import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage, auth } from '../../firebase';
import {
    Upload,
    X,
    ArrowLeft,
    Image as ImageIcon,
    FileText,
    Plus,
} from 'lucide-react';
import './Editor.css';

const ADVERT_CATEGORIES = [
    { value: 'tender', label: 'Tender' },
    { value: 'vacancy', label: 'Vacancy' },
    { value: 'notice', label: 'Notice' },
    { value: 'commercial', label: 'Commercial' },
    { value: 'general', label: 'General' },
];

const MAX_IMAGE_MB = 8;
const MAX_PDF_MB = 25;
const MAX_PDFS = 10;

const formatBytes = (bytes) => {
    if (!bytes && bytes !== 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const isPdfFile = (file) =>
    file?.type === 'application/pdf' || file?.name?.toLowerCase().endsWith('.pdf');

const AdvertUpload = () => {
    const navigate = useNavigate();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('general');
    const [reference, setReference] = useState('');
    const [link, setLink] = useState('');
    const [contactEmail, setContactEmail] = useState('');
    const [contactPhone, setContactPhone] = useState('');
    const [publishedAt, setPublishedAt] = useState(
        new Date().toISOString().slice(0, 10)
    );
    const [closesAt, setClosesAt] = useState('');
    const [status, setStatus] = useState('open');
    const [imageFile, setImageFile] = useState(null);
    const [imagePreview, setImagePreview] = useState('');
    const [pdfFiles, setPdfFiles] = useState([]); // { id, file }
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState('');
    const [isDraggingImage, setIsDraggingImage] = useState(false);
    const [isDraggingPdf, setIsDraggingPdf] = useState(false);

    const acceptImage = (file) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            alert('Please upload an image file (JPG, PNG, WebP, etc.).');
            return;
        }
        if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
            alert(`Image must be under ${MAX_IMAGE_MB} MB.`);
            return;
        }
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(file);
        setImagePreview(URL.createObjectURL(file));
    };

    const addPdfFiles = (fileList) => {
        if (!fileList?.length) return;
        const pdfs = Array.from(fileList).filter(isPdfFile);
        if (pdfs.length === 0) {
            alert('Please upload PDF files only.');
            return;
        }
        if (pdfs.length < fileList.length) {
            alert('Some non-PDF files were skipped.');
        }

        const oversized = pdfs.filter((f) => f.size > MAX_PDF_MB * 1024 * 1024);
        if (oversized.length) {
            alert(`Each PDF must be under ${MAX_PDF_MB} MB. Oversized files were skipped.`);
        }

        const valid = pdfs.filter((f) => f.size <= MAX_PDF_MB * 1024 * 1024);
        setPdfFiles((prev) => {
            const room = Math.max(0, MAX_PDFS - prev.length);
            if (room === 0) {
                alert(`You can attach up to ${MAX_PDFS} PDFs per advert.`);
                return prev;
            }
            if (valid.length > room) {
                alert(`Only ${room} more PDF(s) can be added (max ${MAX_PDFS}).`);
            }
            const next = valid.slice(0, room).map((file) => ({
                id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
                file,
            }));
            return [...prev, ...next];
        });
    };

    const removePdf = (id) => {
        setPdfFiles((prev) => prev.filter((p) => p.id !== id));
    };

    const clearImage = () => {
        if (imagePreview) URL.revokeObjectURL(imagePreview);
        setImageFile(null);
        setImagePreview('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!auth.currentUser) {
            alert('You must be logged in to publish adverts.');
            navigate('/admin/login');
            return;
        }

        if (!title.trim()) {
            alert('Please enter a title.');
            return;
        }

        if (!description.trim() && !imageFile && pdfFiles.length === 0 && !link.trim()) {
            alert('Add a description, image, PDF, or external link so the advert has content.');
            return;
        }

        if (link.trim()) {
            try {
                // eslint-disable-next-line no-new
                new URL(link.trim());
            } catch {
                alert('Please enter a valid URL (including https://).');
                return;
            }
        }

        if (closesAt && publishedAt && closesAt < publishedAt) {
            alert('Closing date cannot be earlier than the publish date.');
            return;
        }

        setUploading(true);
        try {
            let imageUrl = '';
            let imageStoragePath = '';

            if (imageFile) {
                setProgress('Uploading cover image...');
                const imageRef = ref(
                    storage,
                    `adverts/images/${Date.now()}_${imageFile.name}`
                );
                await uploadBytes(imageRef, imageFile);
                imageUrl = await getDownloadURL(imageRef);
                imageStoragePath = imageRef.fullPath;
            }

            const documents = [];
            for (let i = 0; i < pdfFiles.length; i++) {
                const item = pdfFiles[i];
                setProgress(`Uploading PDF ${i + 1} of ${pdfFiles.length}...`);
                const pdfRef = ref(
                    storage,
                    `adverts/pdfs/${Date.now()}_${item.file.name}`
                );
                await uploadBytes(pdfRef, item.file);
                const fileUrl = await getDownloadURL(pdfRef);
                documents.push({
                    fileUrl,
                    fileName: item.file.name,
                    fileSize: item.file.size,
                    mimeType: item.file.type || 'application/pdf',
                    storagePath: pdfRef.fullPath,
                });
            }

            setProgress('Saving advert...');
            await addDoc(collection(db, 'adverts'), {
                title: title.trim(),
                description: description.trim(),
                category,
                reference: reference.trim(),
                link: link.trim(),
                contactEmail: contactEmail.trim(),
                contactPhone: contactPhone.trim(),
                imageUrl,
                imageStoragePath,
                // legacy field for older manager delete path
                storagePath: imageStoragePath,
                documents,
                // convenience fields for single-PDF UI
                pdfUrl: documents[0]?.fileUrl || '',
                pdfFileName: documents[0]?.fileName || '',
                pdfStoragePath: documents[0]?.storagePath || '',
                publishedAt: publishedAt || null,
                closesAt: closesAt || null,
                status,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
                createdBy: auth.currentUser.email || null,
            });

            alert('Advert published successfully.');
            navigate('/admin/adverts');
        } catch (error) {
            console.error('Error publishing advert:', error);
            alert(`Publish failed: ${error.message}`);
        } finally {
            setUploading(false);
            setProgress('');
        }
    };

    return (
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '2rem' }}>
            <button
                type="button"
                onClick={() => navigate('/admin/adverts')}
                className="back-btn"
                style={{
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#6b7280',
                }}
            >
                <ArrowLeft size={20} /> Back to Adverts
            </button>

            <div
                style={{
                    backgroundColor: 'white',
                    padding: '2rem',
                    borderRadius: '12px',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    border: '1px solid rgba(0, 107, 63, 0.08)',
                }}
            >
                <h2
                    style={{
                        marginBottom: '0.5rem',
                        fontSize: '1.5rem',
                        fontWeight: 'bold',
                        color: 'var(--color-primary-dark)',
                    }}
                >
                    Publish Advert
                </h2>
                <p style={{ marginBottom: '1.5rem', color: '#6b7280', fontSize: '0.9rem' }}>
                    Post tenders, vacancies, notices or commercial announcements. Attach cover
                    images and one or more PDF documents for download.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label style={labelStyle}>Title *</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            placeholder="e.g., Invitation to Tender — Western Line Works"
                            style={inputStyle}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label style={labelStyle}>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            rows={5}
                            placeholder="Full summary of the advert, eligibility, submission notes..."
                            style={{ ...inputStyle, resize: 'vertical' }}
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label style={labelStyle}>Category</label>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                            {ADVERT_CATEGORIES.map((c) => (
                                <button
                                    key={c.value}
                                    type="button"
                                    onClick={() => setCategory(c.value)}
                                    style={{
                                        padding: '0.5rem 1rem',
                                        borderRadius: '8px',
                                        border:
                                            category === c.value
                                                ? '2px solid var(--color-primary)'
                                                : '1px solid rgba(0, 107, 63, 0.15)',
                                        background:
                                            category === c.value ? 'var(--color-primary)' : 'white',
                                        color: category === c.value ? '#FFD700' : '#374151',
                                        cursor: 'pointer',
                                        fontWeight: category === c.value ? 600 : 400,
                                        fontSize: '0.85rem',
                                    }}
                                >
                                    {c.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '1rem',
                            marginBottom: '1.25rem',
                        }}
                        className="advert-upload-grid"
                    >
                        <div className="form-group">
                            <label style={labelStyle}>Reference / tender no.</label>
                            <input
                                type="text"
                                value={reference}
                                onChange={(e) => setReference(e.target.value)}
                                placeholder="e.g., GRDA/ITT/2026/014"
                                style={inputStyle}
                            />
                        </div>
                        <div className="form-group">
                            <label style={labelStyle}>Status</label>
                            <select
                                value={status}
                                onChange={(e) => setStatus(e.target.value)}
                                style={inputStyle}
                            >
                                <option value="open">Open</option>
                                <option value="closed">Closed</option>
                                <option value="draft">Draft (hidden from public)</option>
                            </select>
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '1rem',
                            marginBottom: '1.25rem',
                        }}
                    >
                        <div className="form-group">
                            <label style={labelStyle}>Publish date</label>
                            <input
                                type="date"
                                value={publishedAt}
                                onChange={(e) => setPublishedAt(e.target.value)}
                                style={inputStyle}
                            />
                        </div>
                        <div className="form-group">
                            <label style={labelStyle}>Closing / deadline</label>
                            <input
                                type="date"
                                value={closesAt}
                                onChange={(e) => setClosesAt(e.target.value)}
                                style={inputStyle}
                            />
                        </div>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '1rem',
                            marginBottom: '1.25rem',
                        }}
                    >
                        <div className="form-group">
                            <label style={labelStyle}>Contact email</label>
                            <input
                                type="email"
                                value={contactEmail}
                                onChange={(e) => setContactEmail(e.target.value)}
                                placeholder="info@grda.gov.gh"
                                style={inputStyle}
                            />
                        </div>
                        <div className="form-group">
                            <label style={labelStyle}>Contact phone</label>
                            <input
                                type="tel"
                                value={contactPhone}
                                onChange={(e) => setContactPhone(e.target.value)}
                                placeholder="+233 ..."
                                style={inputStyle}
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                        <label style={labelStyle}>External link (optional)</label>
                        <input
                            type="url"
                            value={link}
                            onChange={(e) => setLink(e.target.value)}
                            placeholder="https://..."
                            style={inputStyle}
                        />
                    </div>

                    {/* Cover image */}
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label style={labelStyle}>Cover image (optional)</label>
                        <div
                            className={`gallery-drop-zone ${isDraggingImage ? 'active' : ''}`}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingImage(true);
                            }}
                            onDragLeave={(e) => {
                                e.preventDefault();
                                setIsDraggingImage(false);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingImage(false);
                                acceptImage(e.dataTransfer.files?.[0]);
                            }}
                            style={{ minHeight: '160px', padding: '1.25rem' }}
                        >
                            {imagePreview ? (
                                <div style={{ position: 'relative' }}>
                                    <img
                                        src={imagePreview}
                                        alt="Preview"
                                        style={{
                                            width: '100%',
                                            maxHeight: '260px',
                                            objectFit: 'cover',
                                            borderRadius: '8px',
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={clearImage}
                                        style={removeBtnStyle}
                                    >
                                        <X size={16} /> Remove
                                    </button>
                                </div>
                            ) : (
                                <label style={dropLabelStyle}>
                                    <Upload size={36} />
                                    <span>Drag & drop cover image, or click to browse</span>
                                    <span style={{ fontSize: '0.8rem' }}>
                                        JPG, PNG, WebP · max {MAX_IMAGE_MB} MB
                                    </span>
                                    <ImageIcon size={18} />
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => acceptImage(e.target.files?.[0])}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>

                    {/* PDF attachments */}
                    <div className="form-group" style={{ marginBottom: '1.5rem' }}>
                        <label style={labelStyle}>
                            PDF documents ({pdfFiles.length}/{MAX_PDFS})
                        </label>
                        <div
                            className={`gallery-drop-zone ${isDraggingPdf ? 'active' : ''}`}
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDraggingPdf(true);
                            }}
                            onDragLeave={(e) => {
                                e.preventDefault();
                                setIsDraggingPdf(false);
                            }}
                            onDrop={(e) => {
                                e.preventDefault();
                                setIsDraggingPdf(false);
                                addPdfFiles(e.dataTransfer.files);
                            }}
                            style={{ minHeight: '140px', padding: '1.25rem' }}
                        >
                            <label style={dropLabelStyle}>
                                <FileText size={36} />
                                <span>Drag & drop PDF documents, or click to browse</span>
                                <span style={{ fontSize: '0.8rem' }}>
                                    Up to {MAX_PDFS} files · {MAX_PDF_MB} MB each
                                </span>
                                <input
                                    type="file"
                                    accept="application/pdf,.pdf"
                                    multiple
                                    onChange={(e) => {
                                        addPdfFiles(e.target.files);
                                        e.target.value = '';
                                    }}
                                    style={{ display: 'none' }}
                                />
                            </label>
                        </div>

                        {pdfFiles.length > 0 && (
                            <ul
                                style={{
                                    listStyle: 'none',
                                    margin: '0.85rem 0 0',
                                    padding: 0,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.5rem',
                                }}
                            >
                                {pdfFiles.map((item) => (
                                    <li
                                        key={item.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '0.75rem',
                                            padding: '0.65rem 0.85rem',
                                            borderRadius: '8px',
                                            border: '1px solid rgba(0, 107, 63, 0.12)',
                                            background: '#f8faf9',
                                        }}
                                    >
                                        <FileText size={18} color="var(--color-primary)" />
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div
                                                style={{
                                                    fontWeight: 600,
                                                    fontSize: '0.88rem',
                                                    color: 'var(--color-primary-dark)',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace: 'nowrap',
                                                }}
                                            >
                                                {item.file.name}
                                            </div>
                                            <div style={{ fontSize: '0.75rem', color: '#9ca3af' }}>
                                                {formatBytes(item.file.size)}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removePdf(item.id)}
                                            style={{
                                                background: 'none',
                                                border: 'none',
                                                cursor: 'pointer',
                                                color: '#dc2626',
                                                padding: '0.25rem',
                                            }}
                                            aria-label="Remove PDF"
                                        >
                                            <X size={18} />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {pdfFiles.length > 0 && pdfFiles.length < MAX_PDFS && (
                            <button
                                type="button"
                                onClick={() =>
                                    document.getElementById('advert-pdf-extra')?.click()
                                }
                                style={{
                                    marginTop: '0.75rem',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.4rem',
                                    background: 'white',
                                    border: '1px dashed rgba(0, 107, 63, 0.35)',
                                    borderRadius: '8px',
                                    padding: '0.5rem 0.85rem',
                                    cursor: 'pointer',
                                    color: 'var(--color-primary)',
                                    fontWeight: 600,
                                    fontSize: '0.85rem',
                                }}
                            >
                                <Plus size={16} /> Add another PDF
                            </button>
                        )}
                        <input
                            id="advert-pdf-extra"
                            type="file"
                            accept="application/pdf,.pdf"
                            multiple
                            onChange={(e) => {
                                addPdfFiles(e.target.files);
                                e.target.value = '';
                            }}
                            style={{ display: 'none' }}
                        />
                    </div>

                    {progress ? (
                        <p
                            style={{
                                marginBottom: '1rem',
                                color: 'var(--color-primary)',
                                fontWeight: 600,
                                fontSize: '0.9rem',
                            }}
                        >
                            {progress}
                        </p>
                    ) : null}

                    <button
                        type="submit"
                        disabled={uploading}
                        style={{
                            width: '100%',
                            padding: '0.875rem',
                            background: uploading
                                ? '#d1d5db'
                                : 'linear-gradient(135deg, #FFD700, #FDB913)',
                            color: uploading ? '#9ca3af' : '#003d23',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: uploading ? 'not-allowed' : 'pointer',
                            fontWeight: 700,
                            fontSize: '1rem',
                            boxShadow: uploading
                                ? 'none'
                                : '0 4px 15px rgba(255, 215, 0, 0.3)',
                        }}
                    >
                        {uploading ? 'Publishing...' : 'Publish Advert'}
                    </button>
                </form>
            </div>
        </div>
    );
};

const labelStyle = {
    display: 'block',
    marginBottom: '0.5rem',
    fontWeight: 600,
    color: 'var(--color-primary-dark)',
};

const inputStyle = {
    width: '100%',
    padding: '0.75rem',
    borderRadius: '8px',
    border: '1px solid rgba(0, 107, 63, 0.15)',
    fontSize: '0.95rem',
};

const dropLabelStyle = {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '0.45rem',
    cursor: 'pointer',
    color: '#9ca3af',
    textAlign: 'center',
    minHeight: '110px',
};

const removeBtnStyle = {
    position: 'absolute',
    top: '0.75rem',
    right: '0.75rem',
    background: 'rgba(0,0,0,0.55)',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    padding: '0.4rem 0.65rem',
    cursor: 'pointer',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '0.35rem',
};

export default AdvertUpload;
