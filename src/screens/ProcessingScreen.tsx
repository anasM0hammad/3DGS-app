import React, { useEffect, useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { processVideoToPointCloud } from '../utils/videoProcessor';
import type { GaussianPoint } from '../utils/plyLoader';
import './ProcessingScreen.css';

export const ProcessingScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { videoPath } = location.state || {};

  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('Initializing...');
  const [error, setError] = useState<string | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasStartedRef = useRef(false);

  useEffect(() => {
    console.log('ProcessingScreen mounted, videoPath:', videoPath);
    
    if (!videoPath) {
      console.log('No videoPath, navigating to /');
      navigate('/');
      return;
    }

    // Prevent double execution (handles React Strict Mode)
    if (hasStartedRef.current) {
      console.log('Already started processing, skipping');
      return;
    }
    
    hasStartedRef.current = true;
    console.log('Starting processing...');

    const controller = new AbortController();
    abortControllerRef.current = controller;
    
    processVideo(controller.signal);

    // Only cleanup on real unmount, not on Strict Mode remount
    return () => {
      console.log('ProcessingScreen cleanup');
      // Don't abort automatically - only user should abort
    };
  }, [videoPath, navigate]);

  const processVideo = async (signal: AbortSignal) => {
    console.log('processVideo started');
    
    try {
      setStatus('Extracting frames from video...');
      setProgress(10);

      const points: GaussianPoint[] = await processVideoToPointCloud(
        videoPath,
        (progressValue: number, statusText: string) => {
          console.log(`Progress: ${progressValue}% - ${statusText}`);
          setProgress(progressValue);
          setStatus(statusText);
        },
        signal
      );

      if (signal.aborted) {
        console.log('Signal aborted after processing');
        return;
      }

      console.log('Processing complete, navigating to editor');
      setStatus('Processing complete!');
      setProgress(100);

      // Navigate to editor with generated points
      setTimeout(() => {
        if (!signal.aborted) {
          navigate('/editor', { state: { generatedPoints: points } });
        }
      }, 500);

    } catch (err) {
      if (err instanceof Error && err.message === 'Cancelled') {
        console.log('Processing cancelled by user');
        navigate('/');
        return;
      }
      console.error('Processing failed:', err);
      setError(err instanceof Error ? err.message : 'Processing failed');
      setStatus('Processing failed');
    }
  };

  const handleCancel = () => {
    console.log('User clicked cancel');
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    navigate('/');
  };

  if (error) {
    return (
      <div className="processing-screen">
        <div className="processing-screen__container">
          <div className="processing-screen__error">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ff6b35" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            <h2>Processing Failed</h2>
            <p>{error}</p>
            <button onClick={handleCancel}>Go Back</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="processing-screen">
      <div className="processing-screen__container">
        <div className="processing-screen__content">
          <h1 className="processing-screen__title">Processing Video</h1>
          
          <div className="processing-screen__spinner">
            <div className="spinner"></div>
          </div>

          <div className="processing-screen__progress">
            <div className="progress-bar">
              <div 
                className="progress-bar__fill" 
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="progress-text">{progress}%</p>
          </div>

          <p className="processing-screen__status">{status}</p>

          <button 
            className="processing-screen__cancel" 
            onClick={handleCancel}
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

