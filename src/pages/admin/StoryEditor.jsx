import React, { useState, useEffect } from 'react';
import { collection, addDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../../firebase';
import { useNavigate, useParams } from 'react-router-dom';
import { Upload, X, ArrowLeft, Tag, Plus, Bold, Italic, List, ListOrdered, Heading, Quote, FileText, Link as LinkIcon, Mail, Palette, Pin } from 'lucide-react';
import './Editor.css';

// Available categories
const CATEGORIES = [
    { value: 'news', label: 'News & Updates' },
    { value: 'press', label: 'Press Releases' },
    { value: 'articles', label: 'Articles' },
    { value: 'events', label: 'Events' }
];

const TEXT_COLORS = [
    { name: 'Default', value: '' },
    { name: 'GRDA Green', value: '#006B3F' },
    { name: 'Dark Green', value: '#003d23' },
    { name: 'Gold', value: '#B39700' },
    { name: 'Red', value: '#CE1126' },
    { name: 'Blue', value: '#1D4ED8' },
    { name: 'Black', value: '#111827' },
    { name: 'Gray', value: '#6B7280' },
];

const normalizeUrl = (raw) => {
    const value = (raw || '').trim();
    if (!value) return '';
    if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
    if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(value)) return `mailto:${value}`;
    return `https://${value}`;
};

/* Rich Text Toolbar Component */
const RichTextToolbar = ({ content, setContent, textAreaRef }) => {
    const [colorOpen, setColorOpen] = useState(false);

    const insertAtSelection = (tagStart, tagEnd = '', selectInner = true) => {
        const textarea = textAreaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = content.substring(start, end);
        const before = content.substring(0, start);
        const after = content.substring(end);

        const newText = before + tagStart + text + tagEnd + after;
        setContent(newText);

        setTimeout(() => {
            textarea.focus();
            if (selectInner && text) {
                textarea.setSelectionRange(start + tagStart.length, end + tagStart.length);
            } else {
                const cursor = start + tagStart.length + text.length;
                textarea.setSelectionRange(cursor, cursor);
            }
        }, 0);
    };

    const applyTextColor = (color) => {
        const textarea = textAreaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        if (start === end) {
            alert('Select the words you want to color first.');
            setColorOpen(false);
            return;
        }

        const selected = content.substring(start, end);
        // Strip existing color span wrappers on the selection so colors don't nest forever
        const cleaned = selected
            .replace(/^<span style="color:\s*[^"]+">/i, '')
            .replace(/<\/span>$/i, '');

        const markup = color
            ? `<span style="color: ${color}">${cleaned}</span>`
            : cleaned;

        const before = content.substring(0, start);
        const after = content.substring(end);
        setContent(before + markup + after);
        setColorOpen(false);

        setTimeout(() => {
            textarea.focus();
            const cursor = before.length + markup.length;
            textarea.setSelectionRange(cursor, cursor);
        }, 0);
    };

    const insertLink = () => {
        const textarea = textAreaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = content.substring(start, end).trim();

        const rawUrl = window.prompt(
            'Enter website URL (e.g. https://grda.gov.gh or www.example.com):',
            selected.startsWith('http') ? selected : 'https://'
        );
        if (rawUrl === null) return;

        const href = normalizeUrl(rawUrl);
        if (!href) return;

        const label = selected && !selected.startsWith('http')
            ? selected
            : (window.prompt('Link text to display:', href.replace(/^https?:\/\//i, '')) || href);

        const markup = `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`;
        const before = content.substring(0, start);
        const after = content.substring(end);
        setContent(before + markup + after);

        setTimeout(() => {
            textarea.focus();
            const cursor = before.length + markup.length;
            textarea.setSelectionRange(cursor, cursor);
        }, 0);
    };

    const insertEmail = () => {
        const textarea = textAreaRef.current;
        if (!textarea) return;

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = content.substring(start, end).trim();

        const defaultEmail = /^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(selected) ? selected : '';
        const email = window.prompt('Enter email address:', defaultEmail);
        if (email === null) return;

        const clean = email.trim();
        if (!/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(clean)) {
            alert('Please enter a valid email address.');
            return;
        }

        const label = selected && !selected.includes('@') ? selected : clean;
        const markup = `<a href="mailto:${clean}">${label}</a>`;
        const before = content.substring(0, start);
        const after = content.substring(end);
        setContent(before + markup + after);

        setTimeout(() => {
            textarea.focus();
            const cursor = before.length + markup.length;
            textarea.setSelectionRange(cursor, cursor);
        }, 0);
    };

    return (
        <div className="rich-text-toolbar">
            <div className="toolbar-group">
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<b>', '</b>')} title="Bold">
                    <Bold />
                </button>
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<i>', '</i>')} title="Italic">
                    <Italic />
                </button>
            </div>
            <div className="toolbar-group">
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<h2>', '</h2>')} title="Heading 2">
                    <Heading /> <span style={{ fontSize: '10px', marginLeft: '2px', fontWeight: 'bold' }}>2</span>
                </button>
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<h3>', '</h3>')} title="Heading 3">
                    <Heading /> <span style={{ fontSize: '10px', marginLeft: '2px', fontWeight: 'bold' }}>3</span>
                </button>
            </div>
            <div className="toolbar-group">
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<ul>\n<li>', '</li>\n</ul>')} title="Bullet List">
                    <List />
                </button>
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<ol>\n<li>', '</li>\n</ol>')} title="Numbered List">
                    <ListOrdered />
                </button>
            </div>
            <div className="toolbar-group">
                <button type="button" className="toolbar-btn" onClick={() => insertAtSelection('<blockquote>', '</blockquote>')} title="Quote">
                    <Quote />
                </button>
            </div>
            <div className="toolbar-group">
                <button type="button" className="toolbar-btn" onClick={insertLink} title="Insert hyperlink">
                    <LinkIcon />
                </button>
                <button type="button" className="toolbar-btn" onClick={insertEmail} title="Insert email link">
                    <Mail />
                </button>
            </div>
            <div className="toolbar-group toolbar-color-group">
                <button
                    type="button"
                    className={`toolbar-btn ${colorOpen ? 'active' : ''}`}
                    onClick={() => setColorOpen((open) => !open)}
                    title="Text color"
                >
                    <Palette />
                </button>
                {colorOpen && (
                    <div className="toolbar-color-panel" role="listbox" aria-label="Text color">
                        {TEXT_COLORS.map((c) => (
                            <button
                                key={c.name}
                                type="button"
                                className="toolbar-color-swatch"
                                title={c.name}
                                onClick={() => applyTextColor(c.value)}
                                style={
                                    c.value
                                        ? { background: c.value }
                                        : { background: '#fff', border: '1px dashed #9ca3af' }
                                }
                            >
                                {!c.value && 'A'}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const StoryEditor = () => {
    const { id } = useParams(); // If id exists, we're editing
    const isEditMode = Boolean(id);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [content, setContent] = useState(''); // Full story content
    const [category, setCategory] = useState('news'); // Default category
    const [pinned, setPinned] = useState(false);
    const [link, setLink] = useState('');
    const [linkText, setLinkText] = useState('');
    const [statValue, setStatValue] = useState('');
    const [statLabel, setStatLabel] = useState('');
    const [pdfFile, setPdfFile] = useState(null);
    const [pdfPreview, setPdfPreview] = useState(null);
    const [existingPdfUrl, setExistingPdfUrl] = useState('');
    const [pdfFileName, setPdfFileName] = useState('');
    const [image, setImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [existingImageUrl, setExistingImageUrl] = useState('');
    const [gallery, setGallery] = useState([]); // Array of { id, url, file }
    const [loading, setLoading] = useState(false);
    const [initialLoading, setInitialLoading] = useState(isEditMode);
    const navigate = useNavigate();
    const contentRef = React.useRef(null);

    // Load existing story data if in edit mode
    useEffect(() => {
        if (isEditMode) {
            const fetchStory = async () => {
                try {
                    const storyDoc = await getDoc(doc(db, "stories", id));
                    if (storyDoc.exists()) {
                        const data = storyDoc.data();
                        setTitle(data.title || '');
                        setDescription(data.description || '');
                        setContent(data.content || '');
                        setCategory(data.category || 'news');
                        setPinned(Boolean(data.pinned));
                        setLink(data.link || '');
                        setLinkText(data.linkText || '');
                        if (data.stats) {
                            setStatValue(data.stats.value || '');
                            setStatLabel(data.stats.label || '');
                        }
                        if (data.pdfUrl) {
                            setExistingPdfUrl(data.pdfUrl);
                            setPdfPreview(data.pdfUrl);
                            setPdfFileName(data.pdfFileName || 'Document.pdf');
                        }
                        // Legacy: stories that were PDF-only still load content if present
                        if (data.contentType === 'pdf' && data.pdfUrl && !data.content) {
                            // keep attachment fields; body stays empty
                        }
                        setExistingImageUrl(data.image || '');
                        setImagePreview(data.image || null);

                        if (data.gallery && Array.isArray(data.gallery)) {
                            setGallery(data.gallery.map((item, index) => {
                                const isObj = typeof item === 'object' && item !== null;
                                return {
                                    id: `existing-${index}`,
                                    url: isObj ? item.url : item,
                                    type: isObj ? item.type : (typeof item === 'string' && item.match(/\.(mp4|webm|ogg)(\?.*)?$/i) ? 'video' : 'image'),
                                    file: null
                                };
                            }));
                        }
                    } else {
                        alert("Story not found");
                        navigate('/admin/dashboard');
                    }
                } catch (error) {
                    console.error("Error fetching story:", error);
                    alert("Failed to load story");
                } finally {
                    setInitialLoading(false);
                }
            };
            fetchStory();
        }
    }, [id, isEditMode, navigate]);

    const handleImageChange = (e) => {
        if (e.target.files[0]) {
            setImage(e.target.files[0]);
            setImagePreview(URL.createObjectURL(e.target.files[0]));
            setExistingImageUrl(''); // Clear existing image when new one selected
        }
    };

    const handleGalleryUpload = (e) => {
        if (e.target.files) {
            const newFiles = Array.from(e.target.files);
            const newGalleryItems = newFiles.map(file => ({
                id: `new-${Date.now()}-${Math.random()}`,
                url: URL.createObjectURL(file),
                file: file,
                type: file.type.startsWith('video/') ? 'video' : 'image'
            }));
            setGallery(prev => [...prev, ...newGalleryItems]);
        }
    };

    const removeGalleryImage = (itemId) => {
        setGallery(prev => prev.filter(item => item.id !== itemId));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        // Only require image for new stories
        if (!isEditMode && !image) {
            alert("Please select an image");
            return;
        }

        setLoading(true);
        try {
            let imageUrl = existingImageUrl;

            // Upload new main image if selected
            if (image) {
                const storageRef = ref(storage, `hero-stories/${Date.now()}_${image.name}`);
                await uploadBytes(storageRef, image);
                imageUrl = await getDownloadURL(storageRef);
            }

            // Process Gallery Images
            const galleryUrls = [];
            for (const item of gallery) {
                if (item.file) {
                    // New upload
                    const storageRef = ref(storage, `story-gallery/${Date.now()}_${item.file.name}`);
                    await uploadBytes(storageRef, item.file);
                    const url = await getDownloadURL(storageRef);
                    galleryUrls.push({
                        url,
                        type: item.type || (item.file.type.startsWith('video/') ? 'video' : 'image')
                    });
                } else {
                    // Steps:
                    // 1. If existing item is just { id, url }, we might not know type unless we checked extension.
                    // Let's store as object { url, type } in DB moving forward.
                    // For legacy strings, we'll push just the string? No, let's try to convert to object if possible,
                    // BUT `gallery` in DB is an array. If it was array of strings, we should ideally keep it consistent or migrate.
                    // User's DB likely has array of strings.
                    // If I change to array of objects, I might break frontend if it expects strings.
                    // Let's see `StoryDetail.jsx` later. It currently maps `story.gallery`.
                    // For now, let's just push the URL string. Video support might require checking extension on render if we stick to strings.
                    // OR, we verify if user wants rich objects.
                    // Given "add video uploads", best approach is to detect extension on render if we can't change DB schema easily.
                    // But storing `{ url, type: 'video' }` is cleaner.
                    // Let's assume we can push objects. But wait, `StoryDetail` might treat `gallery` as string array.
                    // Let's look at `StoryEditor.jsx` line 128: `setGallery(data.gallery.map((url, index) => ...))`
                    // It assumes strings.
                    // I should stick to Strings for now and detect type by extension in `StoryDetail.jsx`, functionality-wise it's easier.
                    // So here, just push `url`.
                    galleryUrls.push({ url: item.url, type: item.type || 'image' });
                }
            }

            // Upload PDF attachment if selected
            let pdfUrl = existingPdfUrl;
            let savedPdfName = pdfFileName || '';
            if (pdfFile) {
                const pdfRef = ref(storage, `story-pdfs/${Date.now()}_${pdfFile.name}`);
                await uploadBytes(pdfRef, pdfFile);
                pdfUrl = await getDownloadURL(pdfRef);
                savedPdfName = pdfFile.name;
            }

            const hasText = Boolean(content?.trim());
            const storyData = {
                title,
                description,
                // Keep legacy flag for older PDF-only stories; new posts are text + optional attachment
                contentType: hasText || !pdfUrl ? 'text' : 'pdf',
                content: content || '',
                pdfUrl: pdfUrl || '',
                pdfFileName: pdfUrl ? (savedPdfName || 'Document.pdf') : '',
                category,
                pinned,
                link,
                linkText,
                image: imageUrl,
                stats: (statValue || statLabel) ? {
                    value: statValue,
                    label: statLabel
                } : null,
                gallery: galleryUrls,
                updatedAt: new Date()
            };

            if (isEditMode) {
                // Update existing story
                await updateDoc(doc(db, "stories", id), storyData);
            } else {
                // Create new story
                storyData.createdAt = new Date();
                await addDoc(collection(db, "stories"), storyData);
            }

            navigate('/admin/dashboard');
        } catch (error) {
            console.error("Error saving story:", error);
            alert("Failed to save story. Check console for details.");
        } finally {
            setLoading(false);
        }
    };

    // Drag and Drop handlers
    const [isDragging, setIsDragging] = useState(false);

    const handleDragOver = (e) => {
        e.preventDefault();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);

        if (e.dataTransfer.files) {
            const newFiles = Array.from(e.dataTransfer.files).filter(file =>
                file.type.startsWith('image/') || file.type.startsWith('video/')
            );
            const newGalleryItems = newFiles.map(file => ({
                id: `new-${Date.now()}-${Math.random()}`,
                url: URL.createObjectURL(file), // Create preview URL
                file: file,
                type: file.type.startsWith('video/') ? 'video' : 'image'
            }));
            setGallery(prev => [...prev, ...newGalleryItems]);
        }
    };

    if (initialLoading) {
        return (
            <div className="admin-loading">
                <p>Loading story...</p>
            </div>
        );
    }

    return (
        <div className="admin-editor">
            <button
                type="button"
                onClick={() => navigate('/admin/dashboard')}
                className="back-btn"
            >
                <ArrowLeft size={20} /> Back to Dashboard
            </button>

            <div className="editor-header">
                <h1>{isEditMode ? 'Edit Story' : 'Add New Story'}</h1>
            </div>

            <div className="editor-form">
                <form onSubmit={handleSubmit}>
                    {/* ... (previous form fields omitted for brevity, but I will include them in context if needed, but here I am creating a chunk that starts from `if (initialLoading)` so I need to be careful. Wait, I should target the return block mainly, but I need to insert the handler functions first. Let's do a multi-replace or carefully target) */}
                    {/* Actually, let's look at where I can insert the handlers. Line 102 seems good, before `handleSubmit`. But wait, `handleSubmit` is line 103. I can insert before `if (initialLoading)`.
                    And then I need to update the JSX for the gallery section.
                    
                    Let's utilize `multi_replace_file_content` for this to be safer.
                    */}

                    {/* Category Selection */}
                    <div className="form-group full-width">
                        <label>
                            <Tag size={16} />
                            Category
                        </label>
                        <div className="category-select">
                            {CATEGORIES.map(cat => (
                                <button
                                    key={cat.value}
                                    type="button"
                                    onClick={() => setCategory(cat.value)}
                                    className={`category-btn ${category === cat.value ? 'active' : ''}`}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group full-width">
                        <label className="pin-toggle-label">
                            <input
                                type="checkbox"
                                checked={pinned}
                                onChange={(e) => setPinned(e.target.checked)}
                            />
                            <Pin size={16} />
                            <span>
                                Pin this story
                                <small>Pinned stories stay at the top of the homepage, media page, and hero slider.</small>
                            </span>
                        </label>
                    </div>

                    <div className="form-group full-width">
                        <label>Title</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            required
                            placeholder="e.g., Commissioning of New Line"
                        />
                    </div>

                    <div className="form-group full-width">
                        <label>Short Description (Slider Preview)</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            required
                            rows="2"
                            placeholder="Brief teaser text that appears on the hero slider..."
                        />
                    </div>

                    <div className="form-group full-width has-toolbar">
                        <label>Full Story Content</label>
                        <RichTextToolbar content={content} setContent={setContent} textAreaRef={contentRef} />
                        <textarea
                            ref={contentRef}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            rows="14"
                            placeholder="Write the full story here... Use the toolbar above to format text, add links, or email addresses."
                        />
                        <p className="form-help">
                            Tip: select words, then use the palette for color, or the link/email buttons to make them clickable.
                        </p>
                    </div>

                    <div className="form-group full-width">
                        <label>Attach PDF (optional)</label>
                        <p className="form-help" style={{ marginTop: 0, marginBottom: '0.75rem' }}>
                            Readers can view or download this PDF on the story page.
                        </p>
                        <div className="pdf-upload-area">
                            {pdfPreview ? (
                                <div className="pdf-preview-container">
                                    <div className="pdf-attached-meta">
                                        <FileText size={22} />
                                        <div>
                                            <strong>{pdfFileName || pdfFile?.name || 'Attached PDF'}</strong>
                                            <span>Ready to publish — visitors can view or download</span>
                                        </div>
                                    </div>
                                    <iframe
                                        src={pdfPreview}
                                        title="PDF Preview"
                                        className="pdf-preview-embed"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPdfFile(null);
                                            setPdfPreview(null);
                                            setExistingPdfUrl('');
                                            setPdfFileName('');
                                        }}
                                        className="remove-image-btn"
                                    >
                                        <X size={16} /> Remove PDF
                                    </button>
                                </div>
                            ) : (
                                <label className="upload-placeholder pdf-placeholder">
                                    <FileText size={40} />
                                    <div>Click to attach a PDF</div>
                                    <span className="upload-hint">EOIs, forms, reports, circulars — anything readers should open or download</span>
                                    <input
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        onChange={(e) => {
                                            if (e.target.files[0]) {
                                                const file = e.target.files[0];
                                                setPdfFile(file);
                                                setPdfFileName(file.name);
                                                setPdfPreview(URL.createObjectURL(file));
                                                setExistingPdfUrl('');
                                            }
                                        }}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label>External Link (Optional)</label>
                            <input
                                type="text"
                                value={link}
                                onChange={(e) => setLink(e.target.value)}
                                placeholder="/projects or https://..."
                            />
                            <p className="form-help">
                                Leave blank to use "Read More" for full story
                            </p>
                        </div>
                        <div className="form-group">
                            <label>Button Text</label>
                            <input
                                type="text"
                                value={linkText}
                                onChange={(e) => setLinkText(e.target.value)}
                                placeholder="Read More"
                            />
                        </div>
                    </div>

                    <div className="form-grid">
                        <div className="form-group">
                            <label>Statistic Value (Optional)</label>
                            <input
                                type="text"
                                value={statValue}
                                onChange={(e) => setStatValue(e.target.value)}
                                placeholder="e.g., 2027, 9, 160km"
                            />
                            <p className="form-help">
                                Shown as the main number in the slider status box
                            </p>
                        </div>
                        <div className="form-group">
                            <label>Statistic Label (Optional)</label>
                            <input
                                type="text"
                                value={statLabel}
                                onChange={(e) => setStatLabel(e.target.value)}
                                placeholder="e.g., Target Year, Board Members"
                            />
                            <p className="form-help">
                                Shown below the value in the slider status box
                            </p>
                        </div>
                    </div>

                    <div className="form-group full-width">
                        <label>Background Image</label>
                        <div className="image-upload-area">
                            {imagePreview ? (
                                <div className="image-preview-container">
                                    <img src={imagePreview} alt="Preview" className="image-preview" />
                                    <button
                                        type="button"
                                        onClick={() => { setImage(null); setImagePreview(null); setExistingImageUrl(''); }}
                                        className="remove-image-btn"
                                    >
                                        <X size={16} />
                                    </button>
                                </div>
                            ) : (
                                <label className="upload-placeholder">
                                    <Upload size={32} />
                                    <div>Click or drag image to upload</div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleImageChange}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            )}
                        </div>
                    </div>

                    <div className="form-group full-width">
                        <label>Story Gallery / Diary</label>
                        {/* Drag and Drop Gallery Zone */}
                        <div
                            className={`gallery-drop-zone ${isDragging ? 'active' : ''}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                        >
                            {isDragging && (
                                <div className="drop-message">
                                    <Upload size={48} />
                                    <span>Drop images here to add them</span>
                                </div>
                            )}

                            <div className="gallery-grid">
                                {gallery.map((item) => (
                                    <div key={item.id} className="gallery-item">
                                        {item.type === 'video' || (typeof item.url === 'string' && item.url.match(/\.(mp4|webm|ogg)$/i)) ? (
                                            <video src={item.url} className="gallery-video-preview" controls style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                        ) : (
                                            <img src={item.url} alt="Gallery item" />
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => removeGalleryImage(item.id)}
                                            className="gallery-remove-btn"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                ))}
                                <label className="add-gallery-btn">
                                    <Plus size={24} />
                                    <span>Add Photos</span>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        onChange={handleGalleryUpload}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            </div>
                            {!isDragging && (
                                <p className="form-help" style={{ textAlign: 'center', marginTop: '1rem' }}>
                                    Drag & drop images here, or click "Add Photos" to select multiple files.
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="form-actions">
                        <button
                            type="button"
                            onClick={() => navigate('/admin/dashboard')}
                            className="btn btn-secondary"
                            disabled={loading}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary"
                            disabled={loading}
                        >
                            {loading ? 'Saving...' : (isEditMode ? 'Update Story' : 'Create Story')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default StoryEditor;
