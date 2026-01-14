import type { GaussianPoint } from './plyLoader';

type ProgressCallback = (progress: number, status: string) => void;

interface VideoFrame {
  imageData: ImageData;
  timestamp: number;
}

/**
 * Main function to process video into 3D point cloud
 */
export async function processVideoToPointCloud(
  videoPath: string,
  onProgress: ProgressCallback,
  signal?: AbortSignal
): Promise<GaussianPoint[]> {
  
  console.log('processVideoToPointCloud started');
  
  if (signal?.aborted) {
    console.log('Signal already aborted at start');
    throw new Error('Cancelled');
  }
  
  // Step 1: Extract frames from video
  onProgress(20, 'Extracting frames from video...');
  const frames = await extractFramesFromVideo(videoPath, 10);
  console.log(`Extracted ${frames.length} frames`);
  
  if (signal?.aborted) {
    console.log('Signal aborted after frame extraction');
    throw new Error('Cancelled');
  }
  
  // Step 2: Generate 3D point cloud with proper progress tracking
  onProgress(30, 'Analyzing video frames...');
  const points = await generatePointCloudFromFrames(frames, onProgress, signal);
  
  if (signal?.aborted) {
    console.log('Signal aborted after point cloud generation');
    throw new Error('Cancelled');
  }
  
  onProgress(100, 'Complete!');
  console.log(`Processing complete, generated ${points.length} points`);
  return points;
}

/**
 * Extract frames from video at regular intervals
 */
async function extractFramesFromVideo(
  videoPath: string, 
  numFrames: number
): Promise<VideoFrame[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.src = videoPath;
    video.crossOrigin = 'anonymous';
    video.preload = 'auto';

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      reject(new Error('Failed to get canvas context'));
      return;
    }

    const frames: VideoFrame[] = [];

    video.addEventListener('loadedmetadata', () => {
      const duration = video.duration;
      const interval = duration / numFrames;

      canvas.width = Math.min(video.videoWidth, 640);
      canvas.height = Math.min(video.videoHeight, 480);

      let currentFrame = 0;

      const captureFrame = () => {
        if (currentFrame >= numFrames) {
          resolve(frames);
          return;
        }

        const timestamp = currentFrame * interval;
        video.currentTime = timestamp;
      };

      video.addEventListener('seeked', () => {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        frames.push({
          imageData,
          timestamp: video.currentTime
        });

        currentFrame++;
        captureFrame();
      });

      captureFrame();
    });

    video.addEventListener('error', () => {
      reject(new Error('Failed to load video'));
    });

    video.load();
  });
}

/**
 * Generate 3D gaussian splats from video frames using depth estimation
 */
async function generatePointCloudFromFrames(
  frames: VideoFrame[],
  onProgress: ProgressCallback,
  signal?: AbortSignal
): Promise<GaussianPoint[]> {
  if (frames.length < 3) {
    throw new Error('Need at least 3 frames for 3D reconstruction');
  }
  
  const width = frames[0].imageData.width;
  const height = frames[0].imageData.height;
  
  console.log(`🎬 Processing ${frames.length} frames (${width}x${height})`);
  
  // Step 1: Estimate depth maps for each frame
  onProgress(35, 'Estimating depth maps...');
  await yieldToMain();
  if (signal?.aborted) throw new Error('Cancelled');
  
  const depthMaps = estimateDepthMapsFromMotion(frames);
  console.log(`✓ Generated ${depthMaps.length} depth maps`);
  
  // Step 2: Create 3D gaussians from depth maps
  onProgress(55, 'Creating 3D gaussians...');
  await yieldToMain();
  if (signal?.aborted) throw new Error('Cancelled');
  
  const gaussians = createGaussiansFromDepthMaps(frames, depthMaps);
  console.log(`✓ Created ${gaussians.length} gaussian splats`);
  
  // Step 3: Merge and refine gaussians
  onProgress(75, 'Merging and refining...');
  await yieldToMain();
  if (signal?.aborted) throw new Error('Cancelled');
  
  const merged = mergeAndRefineGaussians(gaussians);
  console.log(`✓ Refined to ${merged.length} gaussians`);
  
  // Step 4: Final cleanup
  onProgress(90, 'Finalizing...');
  await yieldToMain();
  if (signal?.aborted) throw new Error('Cancelled');
  
  const final = finalizeGaussians(merged);
  console.log(`✓ Final model: ${final.length} gaussian splats`);
  
  if (final.length < 100) {
    throw new Error('Reconstruction failed - not enough valid gaussians. Try a clearer video with more object detail.');
  }
  
  // Decimate if too many
  if (final.length > 50000) {
    const decimation = Math.ceil(final.length / 50000);
    const decimated = final.filter((_, idx) => idx % decimation === 0);
    console.log(`✓ Decimated to ${decimated.length} gaussians`);
    return decimated;
  }
  
  return final;
}

/**
 * Yield control back to the main thread to keep UI responsive
 */
function yieldToMain(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

interface DepthMap {
  width: number;
  height: number;
  depths: Float32Array; // Depth value per pixel
  confidence: Float32Array; // Confidence per pixel
}

/**
 * Estimate depth maps from motion using optical flow and parallax
 */
function estimateDepthMapsFromMotion(frames: VideoFrame[]): DepthMap[] {
  const depthMaps: DepthMap[] = [];
  const width = frames[0].imageData.width;
  const height = frames[0].imageData.height;
  
  for (let i = 0; i < frames.length; i++) {
    const currentFrame = frames[i];
    const depths = new Float32Array(width * height);
    const confidence = new Float32Array(width * height);
    
    // Compare with neighboring frames to estimate depth via parallax
    const neighbors: number[] = [];
    if (i > 0) neighbors.push(i - 1);
    if (i < frames.length - 1) neighbors.push(i + 1);
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        const pixelIdx = idx * 4;
        
        const r = currentFrame.imageData.data[pixelIdx];
        const g = currentFrame.imageData.data[pixelIdx + 1];
        const b = currentFrame.imageData.data[pixelIdx + 2];
        
        // Skip background pixels
        const brightness = (r + g + b) / 3;
        if (brightness < 25 || brightness > 240) {
          depths[idx] = -1; // Invalid
          confidence[idx] = 0;
          continue;
        }
        
        // Estimate depth from motion parallax and texture
        const depth = estimatePixelDepth(x, y, currentFrame, frames, neighbors, width, height);
        depths[idx] = depth.value;
        confidence[idx] = depth.confidence;
      }
    }
    
    depthMaps.push({ width, height, depths, confidence });
  }
  
  return depthMaps;
}

interface DepthEstimate {
  value: number;
  confidence: number;
}

/**
 * Estimate depth for a single pixel using multiple cues
 */
function estimatePixelDepth(
  x: number,
  y: number,
  currentFrame: VideoFrame,
  allFrames: VideoFrame[],
  neighborIndices: number[],
  width: number,
  height: number
): DepthEstimate {
  
  const idx = (y * width + x) * 4;
  const currentR = currentFrame.imageData.data[idx];
  const currentG = currentFrame.imageData.data[idx + 1];
  const currentB = currentFrame.imageData.data[idx + 2];
  
  // 1. Depth from texture/gradient (high frequency = closer)
  const textureDepth = estimateDepthFromTexture(x, y, currentFrame.imageData, width, height);
  
  // 2. Depth from motion parallax (objects moving more = closer)
  let motionDepth = 1.0;
  let motionConfidence = 0;
  
  if (neighborIndices.length > 0) {
    let totalMotion = 0;
    let validMotion = 0;
    
    for (const neighborIdx of neighborIndices) {
      const neighborFrame = allFrames[neighborIdx];
      
      // Find best match in neighborhood (simplified optical flow)
      let bestMatch = Infinity;
      const searchRadius = 15;
      
      for (let dy = -searchRadius; dy <= searchRadius; dy += 2) {
        for (let dx = -searchRadius; dx <= searchRadius; dx += 2) {
          const nx = x + dx;
          const ny = y + dy;
          
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          
          const nIdx = (ny * width + nx) * 4;
          const nr = neighborFrame.imageData.data[nIdx];
          const ng = neighborFrame.imageData.data[nIdx + 1];
          const nb = neighborFrame.imageData.data[nIdx + 2];
          
          const diff = Math.abs(currentR - nr) + Math.abs(currentG - ng) + Math.abs(currentB - nb);
          
          if (diff < bestMatch) {
            bestMatch = diff;
            if (dx !== 0 || dy !== 0) {
              const motion = Math.sqrt(dx * dx + dy * dy);
              totalMotion += motion;
              validMotion++;
            }
          }
        }
      }
    }
    
    if (validMotion > 0) {
      const avgMotion = totalMotion / validMotion;
      // More motion = closer (inverse relationship)
      motionDepth = Math.max(0.3, Math.min(2.0, 1.5 - (avgMotion / 15)));
      motionConfidence = Math.min(avgMotion / 10, 1.0);
    }
  }
  
  // 3. Combine depth estimates
  const textureWeight = 0.3;
  const motionWeight = 0.7 * motionConfidence;
  const totalWeight = textureWeight + motionWeight;
  
  const finalDepth = (textureDepth * textureWeight + motionDepth * motionWeight) / totalWeight;
  const finalConfidence = totalWeight;
  
  return {
    value: finalDepth,
    confidence: finalConfidence
  };
}

/**
 * Estimate depth from texture/edge strength
 */
function estimateDepthFromTexture(
  x: number,
  y: number,
  imageData: ImageData,
  width: number,
  height: number
): number {
  
  const radius = 3;
  let gradientSum = 0;
  let count = 0;
  
  const centerIdx = (y * width + x) * 4;
  const centerBrightness = (imageData.data[centerIdx] + imageData.data[centerIdx + 1] + imageData.data[centerIdx + 2]) / 3;
  
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (dx === 0 && dy === 0) continue;
      
      const nx = x + dx;
      const ny = y + dy;
      
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      
      const nIdx = (ny * width + nx) * 4;
      const nBrightness = (imageData.data[nIdx] + imageData.data[nIdx + 1] + imageData.data[nIdx + 2]) / 3;
      
      gradientSum += Math.abs(centerBrightness - nBrightness);
      count++;
    }
  }
  
  const avgGradient = count > 0 ? gradientSum / count : 0;
  
  // High gradient (edges/texture) = closer
  // Low gradient (smooth) = farther
  return Math.max(0.4, Math.min(1.8, 1.5 - (avgGradient / 150)));
}

/**
 * Create 3D gaussian splats from frames and depth maps
 */
function createGaussiansFromDepthMaps(
  frames: VideoFrame[],
  depthMaps: DepthMap[]
): GaussianPoint[] {
  
  const gaussians: GaussianPoint[] = [];
  const minConfidence = 0.3;
  
  for (let frameIdx = 0; frameIdx < frames.length; frameIdx++) {
    const frame = frames[frameIdx];
    const depthMap = depthMaps[frameIdx];
    const width = frame.imageData.width;
    const height = frame.imageData.height;
    
    // Camera position (circular motion)
    const angle = (frameIdx / frames.length) * Math.PI * 2;
    const camDist = 1.5;
    const camX = Math.sin(angle) * camDist;
    const camZ = Math.cos(angle) * camDist;
    
    // Sample pixels (not every pixel to keep count reasonable)
    const step = 4;
    
    for (let y = step; y < height - step; y += step) {
      for (let x = step; x < width - step; x += step) {
        const idx = y * width + x;
        const depth = depthMap.depths[idx];
        const conf = depthMap.confidence[idx];
        
        // Skip invalid or low confidence
        if (depth < 0 || conf < minConfidence) continue;
        
        const pixelIdx = idx * 4;
        const r = frame.imageData.data[pixelIdx] / 255;
        const g = frame.imageData.data[pixelIdx + 1] / 255;
        const b = frame.imageData.data[pixelIdx + 2] / 255;
        
        // Convert pixel + depth to 3D position
        const fov = 60 * (Math.PI / 180);
        const aspect = width / height;
        const nx = ((x / width) - 0.5) * 2 * Math.tan(fov / 2) * aspect;
        const ny = -((y / height) - 0.5) * 2 * Math.tan(fov / 2);
        
        // Ray from camera
        const rayX = nx;
        const rayY = ny;
        const rayZ = -1;
        const rayLen = Math.sqrt(rayX * rayX + rayY * rayY + rayZ * rayZ);
        
        // 3D position at depth
        const worldX = camX + (rayX / rayLen) * depth;
        const worldY = (rayY / rayLen) * depth;
        const worldZ = camZ + (rayZ / rayLen) * depth;
        
        // Calculate gaussian scale based on depth and local variance
        const localVariance = calculateLocalVariance(x, y, frame.imageData, width, height);
        const baseScale = depth * 0.01; // Scale with depth
        const varianceScale = 1.0 + localVariance * 0.5;
        const scale = baseScale * varianceScale;
        
        // Calculate rotation to face camera
        const dx = camX - worldX;
        const dy = -worldY;
        const dz = camZ - worldZ;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        
        // Gaussian splat oriented towards camera
        const yaw = Math.atan2(dx, dz);
        const pitch = Math.asin(dy / dist);
        
        gaussians.push({
          position: [worldX, worldY, worldZ],
          color: [r, g, b],
          scale: [scale, scale, scale * 0.5], // Ellipsoid (flatter in depth direction)
          rotation: quaternionFromEuler(pitch, yaw, 0),
          opacity: Math.min(0.9, 0.6 + conf * 0.3),
          id: gaussians.length
        });
      }
    }
  }
  
  return gaussians;
}

/**
 * Calculate local variance (for adaptive gaussian sizing)
 */
function calculateLocalVariance(
  x: number,
  y: number,
  imageData: ImageData,
  width: number,
  height: number
): number {
  
  const radius = 2;
  let sum = 0;
  let sumSq = 0;
  let count = 0;
  
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const nx = x + dx;
      const ny = y + dy;
      
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
      
      const idx = (ny * width + nx) * 4;
      const brightness = (imageData.data[idx] + imageData.data[idx + 1] + imageData.data[idx + 2]) / 3;
      
      sum += brightness;
      sumSq += brightness * brightness;
      count++;
    }
  }
  
  if (count === 0) return 0;
  
  const mean = sum / count;
  const variance = (sumSq / count) - (mean * mean);
  
  return Math.sqrt(Math.max(0, variance)) / 255;
}

/**
 * Convert Euler angles to quaternion
 */
function quaternionFromEuler(pitch: number, yaw: number, roll: number): [number, number, number, number] {
  const cy = Math.cos(yaw * 0.5);
  const sy = Math.sin(yaw * 0.5);
  const cp = Math.cos(pitch * 0.5);
  const sp = Math.sin(pitch * 0.5);
  const cr = Math.cos(roll * 0.5);
  const sr = Math.sin(roll * 0.5);
  
  return [
    sr * cp * cy - cr * sp * sy, // x
    cr * sp * cy + sr * cp * sy, // y
    cr * cp * sy - sr * sp * cy, // z
    cr * cp * cy + sr * sp * sy  // w
  ];
}

/**
 * Merge and refine gaussians (remove duplicates, smooth)
 */
function mergeAndRefineGaussians(gaussians: GaussianPoint[]): GaussianPoint[] {
  console.log('Merging nearby gaussians...');
  
  // Sort by position for spatial coherence
  const sorted = [...gaussians].sort((a, b) => {
    return a.position[0] - b.position[0];
  });
  
  const merged: GaussianPoint[] = [];
  const mergeThreshold = 0.03; // 3cm
  
  for (const gaussian of sorted) {
    let foundMerge = false;
    
    // Try to merge with recent gaussians
    for (let i = Math.max(0, merged.length - 50); i < merged.length; i++) {
      const existing = merged[i];
      
      const dx = gaussian.position[0] - existing.position[0];
      const dy = gaussian.position[1] - existing.position[1];
      const dz = gaussian.position[2] - existing.position[2];
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      
      if (dist < mergeThreshold) {
        // Merge: average positions and colors, keep higher opacity
        existing.position[0] = (existing.position[0] + gaussian.position[0]) / 2;
        existing.position[1] = (existing.position[1] + gaussian.position[1]) / 2;
        existing.position[2] = (existing.position[2] + gaussian.position[2]) / 2;
        
        existing.color[0] = (existing.color[0] + gaussian.color[0]) / 2;
        existing.color[1] = (existing.color[1] + gaussian.color[1]) / 2;
        existing.color[2] = (existing.color[2] + gaussian.color[2]) / 2;
        
        existing.opacity = Math.max(existing.opacity, gaussian.opacity);
        
        foundMerge = true;
        break;
      }
    }
    
    if (!foundMerge) {
      merged.push({ ...gaussian });
    }
  }
  
  console.log(`Merged ${gaussians.length} → ${merged.length} gaussians`);
  return merged;
}

/**
 * Finalize gaussians - remove outliers and ensure quality
 */
function finalizeGaussians(gaussians: GaussianPoint[]): GaussianPoint[] {
  if (gaussians.length === 0) return gaussians;
  
  // Find centroid
  let cx = 0, cy = 0, cz = 0;
  for (const g of gaussians) {
    cx += g.position[0];
    cy += g.position[1];
    cz += g.position[2];
  }
  cx /= gaussians.length;
  cy /= gaussians.length;
  cz /= gaussians.length;
  
  // Calculate distances
  const distances = gaussians.map(g => {
    const dx = g.position[0] - cx;
    const dy = g.position[1] - cy;
    const dz = g.position[2] - cz;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  });
  
  // Find 90th percentile
  const sorted = [...distances].sort((a, b) => a - b);
  const p90 = sorted[Math.floor(sorted.length * 0.9)];
  
  // Keep gaussians within 90th percentile
  const filtered = gaussians.filter((_, idx) => distances[idx] <= p90);
  
  console.log(`Finalized: ${gaussians.length} → ${filtered.length} gaussians (threshold: ${p90.toFixed(3)})`);
  
  return filtered;
}
