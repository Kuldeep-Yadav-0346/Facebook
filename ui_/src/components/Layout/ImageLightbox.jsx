import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, X, ZoomIn, ZoomOut } from 'lucide-react';
import './ImageLightbox.css';

export default function ImageLightbox({
  isOpen = false,
  src = '',
  alt = 'Image preview',
  caption = '',
  gallery = [],
  currentIndex = 0,
  onChangeIndex,
  onClose,
}) {
  const [zoomed, setZoomed] = useState(false);

  const hasGallery = gallery.length > 1;
  const activeItem = hasGallery ? gallery[currentIndex] : null;
  const displaySrc = activeItem?.src || src;
  const displayCaption = activeItem?.caption || caption || alt;

  useEffect(() => {
    setZoomed(false);
  }, [displaySrc, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose?.();
      } else if (hasGallery && e.key === 'ArrowRight') {
        onChangeIndex?.((currentIndex + 1) % gallery.length);
      } else if (hasGallery && e.key === 'ArrowLeft') {
        onChangeIndex?.((currentIndex - 1 + gallery.length) % gallery.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, hasGallery, currentIndex, gallery.length, onChangeIndex, onClose]);

  if (!isOpen || !displaySrc) return null;

  return (
    <div
      className="sm-lightbox-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Full screen image preview"
      onClick={onClose}
    >
      <div className="sm-lightbox-topbar" onClick={(e) => e.stopPropagation()}>
        <div className="sm-lightbox-meta">
          <strong>{displayCaption}</strong>
          {hasGallery && (
            <span>
              {currentIndex + 1} / {gallery.length}
            </span>
          )}
        </div>

        <div className="sm-lightbox-controls">
          <button
            type="button"
            className="sm-lightbox-btn"
            aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
            title={zoomed ? 'Reset zoom' : 'Zoom in'}
            onClick={() => setZoomed((prev) => !prev)}
          >
            {zoomed ? <ZoomOut size={18} /> : <ZoomIn size={18} />}
          </button>

          <a
            href={displaySrc}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="sm-lightbox-btn"
            aria-label="Open or download image"
            title="Open original"
          >
            <Download size={18} />
          </a>

          <button
            type="button"
            className="sm-lightbox-btn is-close"
            aria-label="Close full screen preview"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
      </div>

      <div className="sm-lightbox-stage" onClick={(e) => e.stopPropagation()}>
        {hasGallery && (
          <button
            type="button"
            className="sm-lightbox-nav is-prev"
            aria-label="Previous image"
            onClick={() =>
              onChangeIndex?.((currentIndex - 1 + gallery.length) % gallery.length)
            }
          >
            <ChevronLeft size={24} />
          </button>
        )}

        <div className={`sm-lightbox-img-wrap ${zoomed ? 'is-zoomed' : ''}`}>
          <img
            src={displaySrc}
            alt={displayCaption}
            className="sm-lightbox-img"
            onClick={() => setZoomed((prev) => !prev)}
          />
        </div>

        {hasGallery && (
          <button
            type="button"
            className="sm-lightbox-nav is-next"
            aria-label="Next image"
            onClick={() => onChangeIndex?.((currentIndex + 1) % gallery.length)}
          >
            <ChevronRight size={24} />
          </button>
        )}
      </div>
    </div>
  );
}
