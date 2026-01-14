import { Capacitor } from '@capacitor/core';

export const useCamera = () => {
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  /**
   * Take video using camera
   * Mobile-first: Uses native input with capture attribute
   * Fallback: Uses MediaRecorder for web testing
   */
  const takeVideo = async (): Promise<string | null> => {
    // For native mobile apps, use HTML5 capture attribute
    // This triggers native camera on iOS and Android
    if (isNative || platform === 'android' || platform === 'ios') {
      return captureVideoNative();
    }
    
    // For web browsers, use MediaRecorder API for testing
    return captureVideoWeb();
  };

  /**
   * Pick video from gallery
   * Works on both native and web
   */
  const pickFromGallery = async (): Promise<string | null> => {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'video/*';
      
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) {
          const url = URL.createObjectURL(file);
          resolve(url);
        } else {
          resolve(null);
        }
      };

      input.oncancel = () => {
        resolve(null);
      };

      input.click();
    });
  };

  return {
    takeVideo,
    pickFromGallery,
  };
};

/**
 * Native mobile video capture
 * Uses HTML5 capture attribute - works on iOS and Android
 */
function captureVideoNative(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'video/*';
    input.capture = 'environment'; // This triggers native camera on mobile
    
    input.onchange = (event) => {
      const file = (event.target as HTMLInputElement).files?.[0];
      if (file) {
        const url = URL.createObjectURL(file);
        resolve(url);
      } else {
        resolve(null);
      }
    };

    input.oncancel = () => {
      resolve(null);
    };

    input.click();
  });
}

/**
 * Web browser video capture with MediaRecorder
 * For testing purposes in desktop/mobile browsers
 */
async function captureVideoWeb(): Promise<string | null> {
  try {
    // Request camera access
    const stream = await navigator.mediaDevices.getUserMedia({ 
      video: { facingMode: 'environment' }, 
      audio: true 
    });

    // Create a video element to preview
    const videoElement = document.createElement('video');
    videoElement.srcObject = stream;
    videoElement.muted = true;
    videoElement.playsInline = true;
    await videoElement.play();

    // Create recorder
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9' 
    });

    const chunks: Blob[] = [];

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunks.push(event.data);
      }
    };

    return new Promise((resolve) => {
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        
        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
        
        resolve(url);
      };

      mediaRecorder.onerror = () => {
        stream.getTracks().forEach(track => track.stop());
        resolve(null);
      };

      // Show recording UI
      showRecordingUI(mediaRecorder, videoElement, stream);
    });

  } catch (error) {
    console.error('Error accessing camera:', error);
    // Fallback to native capture if getUserMedia fails
    return captureVideoNative();
  }
}

/**
 * Recording UI for web testing
 */
function showRecordingUI(
  mediaRecorder: MediaRecorder, 
  videoElement: HTMLVideoElement,
  stream: MediaStream
) {
  // Create overlay
  const overlay = document.createElement('div');
  overlay.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: #000000;
    z-index: 9999;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  `;

  // Style video element
  videoElement.style.cssText = `
    width: 100%;
    max-width: 640px;
    height: auto;
    border: 1px solid #ff6b35;
  `;

  // Create controls container
  const controls = document.createElement('div');
  controls.style.cssText = `
    display: flex;
    gap: 20px;
    margin-top: 30px;
  `;

  // Create record button
  const recordButton = document.createElement('button');
  recordButton.textContent = 'START RECORDING';
  recordButton.style.cssText = `
    padding: 15px 30px;
    background: #ff6b35;
    color: white;
    border: none;
    font-size: 13px;
    letter-spacing: 1px;
    cursor: pointer;
    text-transform: uppercase;
    font-weight: 400;
  `;

  // Create stop button
  const stopButton = document.createElement('button');
  stopButton.textContent = 'STOP';
  stopButton.style.cssText = `
    padding: 15px 30px;
    background: transparent;
    color: white;
    border: 1px solid #2a2a2a;
    font-size: 13px;
    letter-spacing: 1px;
    cursor: pointer;
    text-transform: uppercase;
    font-weight: 400;
    display: none;
  `;

  // Create cancel button
  const cancelButton = document.createElement('button');
  cancelButton.textContent = 'CANCEL';
  cancelButton.style.cssText = `
    padding: 15px 30px;
    background: transparent;
    color: white;
    border: 1px solid #2a2a2a;
    font-size: 13px;
    letter-spacing: 1px;
    cursor: pointer;
    text-transform: uppercase;
    font-weight: 400;
  `;

  // Recording indicator
  const indicator = document.createElement('div');
  indicator.textContent = '● RECORDING';
  indicator.style.cssText = `
    color: #ff6b35;
    font-size: 14px;
    letter-spacing: 1px;
    margin-bottom: 20px;
    display: none;
  `;

  let isRecordingStarted = false;

  recordButton.onclick = () => {
    mediaRecorder.start();
    isRecordingStarted = true;
    recordButton.style.display = 'none';
    stopButton.style.display = 'block';
    indicator.style.display = 'block';
  };

  stopButton.onclick = () => {
    if (isRecordingStarted) {
      mediaRecorder.stop();
      document.body.removeChild(overlay);
    }
  };

  cancelButton.onclick = () => {
    if (isRecordingStarted) {
      mediaRecorder.stop();
    }
    stream.getTracks().forEach(track => track.stop());
    document.body.removeChild(overlay);
  };

  // Assemble UI
  controls.appendChild(recordButton);
  controls.appendChild(stopButton);
  controls.appendChild(cancelButton);
  
  overlay.appendChild(indicator);
  overlay.appendChild(videoElement);
  overlay.appendChild(controls);
  
  document.body.appendChild(overlay);
}
