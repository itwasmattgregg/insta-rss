import { useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { processImage, fileToDataURL } from '../../services/imageProcessor';
import { createPost } from '../../services/github';
import type { ProcessedImage } from '../../types';
import './PostCreator.css';

export function PostCreator() {
  const { isAuthenticated, repo } = useAuth();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [processedImage, setProcessedImage] = useState<ProcessedImage | null>(null);
  const [caption, setCaption] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  if (!isAuthenticated || !repo) {
    return (
      <div className="post-creator-container">
        <p>Please authenticate and set up a repository first.</p>
      </div>
    );
  }

  const handleFileSelect = async (file: File) => {
    setError(null);
    setSuccess(false);

    try {
      // Create preview
      const dataUrl = await fileToDataURL(file);
      setPreviewUrl(dataUrl);

      // Process image
      setIsProcessing(true);
      const processed = await processImage(file);
      setProcessedImage(processed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image');
      setPreviewUrl(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileSelect(file);
    }
  };

  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  const handleLibraryClick = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!processedImage) {
      setError('Please select an image first');
      return;
    }

    setIsPosting(true);
    setError(null);
    setSuccess(false);

    try {
      await createPost(
        repo!,
        processedImage.file,
        processedImage.filename,
        caption
      );
      
      setSuccess(true);
      setCaption('');
      setPreviewUrl(null);
      setProcessedImage(null);
      
      // Reset file inputs
      if (fileInputRef.current) fileInputRef.current.value = '';
      if (cameraInputRef.current) cameraInputRef.current.value = '';
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create post');
    } finally {
      setIsPosting(false);
    }
  };

  const handleClear = () => {
    setPreviewUrl(null);
    setProcessedImage(null);
    setCaption('');
    setError(null);
    setSuccess(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  return (
    <div className="post-creator-container">
      <div className="post-creator-card">
        <h2>Create Post</h2>
        <div className="info-note">
          <small>💡 Note: Your image will be live on GitHub Pages shortly after posting. It may take a few moments to appear in feeds.</small>
        </div>

        {success && (
          <div className="success-message">
            ✓ Post created successfully!
            <p className="success-note">
              Your image will be live on GitHub Pages shortly. It may take a few moments to appear in feeds.
            </p>
          </div>
        )}

        {error && <div className="error-message">{error}</div>}

        {!previewUrl ? (
          <div className="upload-section">
            <div className="upload-buttons">
              <button
                type="button"
                onClick={handleCameraClick}
                className="btn btn-camera"
              >
                📷 Take Photo
              </button>
              <button
                type="button"
                onClick={handleLibraryClick}
                className="btn btn-library"
              >
                🖼️ Choose from Library
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileInputChange}
              style={{ display: 'none' }}
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="post-form">
            {isProcessing && (
              <div className="processing-indicator">
                Processing image...
              </div>
            )}

            {previewUrl && (
              <div className="preview-container">
                <img src={previewUrl} alt="Preview" className="preview-image" />
                {processedImage && (
                  <div className="image-info">
                    <small>
                      {processedImage.width} × {processedImage.height} ·{' '}
                      {(processedImage.size / 1024).toFixed(1)} KB
                    </small>
                  </div>
                )}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="caption">Caption (optional)</label>
              <textarea
                id="caption"
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="What's on your mind?"
                rows={3}
                disabled={isPosting}
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={handleClear}
                className="btn btn-secondary"
                disabled={isPosting}
              >
                Clear
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isPosting || isProcessing || !processedImage}
              >
                {isPosting ? 'Posting...' : 'Post'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}