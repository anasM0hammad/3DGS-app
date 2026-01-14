import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { useCamera } from '../hooks/useCamera';
import './UploadScreen.css';

export const UploadScreen: React.FC = () => {
  const { takeVideo, pickFromGallery } = useCamera();
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<{ file: File; url: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const modelInputRef = useRef<HTMLInputElement>(null);

  const handleTakeVideo = async () => {
    try {
      setLoading(true);
      const videoPath = await takeVideo();
      if (videoPath) {
        setSelectedVideo(videoPath);
        console.log('Video captured:', videoPath);
      }
    } catch (error) {
      console.error('Failed to take video:', error);
      alert('Failed to capture video. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handlePickFromGallery = async () => {
    try {
      setLoading(true);
      const videoPath = await pickFromGallery();
      if (videoPath) {
        setSelectedVideo(videoPath);
        console.log('Video selected:', videoPath);
      }
    } catch (error) {
      console.error('Failed to pick video:', error);
      alert('Failed to select video. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddModel = () => {
    modelInputRef.current?.click();
  };

  const handleModelFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setSelectedModel({ file, url });
      console.log('Model selected:', file.name);
    }
  };

  const handleCancel = () => {
    setSelectedVideo(null);
    setSelectedModel(null);
  };

  const handleUploadVideo = () => {
    if (selectedVideo) {
      navigate('/processing', { state: { videoPath: selectedVideo } });
    }
  };

  const handleUploadModel = () => {
    if (selectedModel) {
      navigate('/editor', { 
        state: { 
          modelFile: selectedModel.file,
          modelUrl: selectedModel.url,
          modelType: selectedModel.file.name.split('.').pop()?.toLowerCase()
        } 
      });
    }
  };

  return (
    <div className="upload-screen">
      <div className="upload-screen__container">
        <div className="upload-screen__header">
          <h1 className="upload-screen__title">GSplat</h1>
          <p className="upload-screen__subtitle">
            {selectedVideo || selectedModel ? 'Ready to proceed' : '3D Model Editor'}
          </p>
        </div>

        <div className="upload-screen__content">
          {selectedVideo || selectedModel ? (
            <>
              <div className="upload-screen__preview">
                <p className="upload-screen__preview-text">
                  <span className="upload-screen__check-icon">✓</span>
                  {selectedVideo ? 'Video has been selected' : `Model: ${selectedModel?.file.name}`}
                </p>
              </div>

              <div className="upload-screen__buttons">
                <Button 
                  onClick={selectedVideo ? handleUploadVideo : handleUploadModel}
                  variant="primary"
                  icon="→"
                >
                  {selectedVideo ? 'Process Video' : 'Open in Editor'}
                </Button>

                <Button 
                  onClick={handleCancel}
                  variant="secondary"
                  icon="✕"
                >
                  Cancel
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="upload-screen__section">
                <p className="upload-screen__section-title">Create from Video</p>
                <div className="upload-screen__buttons">
                  <Button 
                    onClick={handlePickFromGallery}
                    variant="primary"
                    icon="↑"
                  >
                    {loading ? 'Loading...' : 'Upload from Gallery'}
                  </Button>

                  <Button 
                    onClick={handleTakeVideo}
                    variant="secondary"
                    icon="●"
                  >
                    {loading ? 'Loading...' : 'Record Video'}
                  </Button>
                </div>
              </div>

              <div className="upload-screen__divider">
                <span>OR</span>
              </div>

              <div className="upload-screen__section">
                <p className="upload-screen__section-title">Edit Existing Model</p>
                <div className="upload-screen__buttons upload-screen__buttons--single">
                  <Button 
                    onClick={handleAddModel}
                    variant="primary"
                    icon="📦"
                  >
                    Add 3D Model
                  </Button>
                </div>
                <p className="upload-screen__formats">
                  Supports: PLY, GLB, GLTF, OBJ, FBX, STL
                </p>
              </div>

              <input
                ref={modelInputRef}
                type="file"
                accept=".ply,.glb,.gltf,.obj,.fbx,.stl"
                onChange={handleModelFileChange}
                style={{ display: 'none' }}
              />
            </>
          )}
        </div>

        <div className="upload-screen__footer">
          <p className="upload-screen__hint">
            {selectedVideo ? 'Process video to generate 3D model' : 
             selectedModel ? 'Open model in editor to start editing' :
             'Upload a 3D model or create one from video'}
          </p>
        </div>
      </div>
    </div>
  );
};

