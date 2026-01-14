import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';
import * as THREE from 'three';
import type { GaussianPoint } from './plyLoader';

export type ModelFormat = 'ply' | 'glb' | 'gltf' | 'obj' | 'fbx' | 'stl';

export interface LoadedModel {
  points?: GaussianPoint[];
  mesh?: THREE.Mesh | THREE.Group;
  format: ModelFormat;
}

/**
 * Load 3D model from file based on format
 */
export async function loadModel(file: File, format: ModelFormat): Promise<LoadedModel> {
  const url = URL.createObjectURL(file);
  
  try {
    switch (format) {
      case 'ply':
        return await loadPLY(url);
      case 'glb':
      case 'gltf':
        return await loadGLTF(url, format);
      case 'obj':
        return await loadOBJ(url);
      case 'fbx':
        return await loadFBX(url);
      case 'stl':
        return await loadSTL(url);
      default:
        throw new Error(`Unsupported format: ${format}`);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Load PLY file
 */
async function loadPLY(url: string): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    const loader = new PLYLoader();
    
    loader.load(
      url,
      (geometry) => {
        const points = convertGeometryToGaussianPoints(geometry);
        resolve({ points, format: 'ply' });
      },
      undefined,
      (error) => reject(new Error(`Failed to load PLY: ${error}`))
    );
  });
}

/**
 * Load GLTF/GLB file
 */
async function loadGLTF(url: string, format: 'gltf' | 'glb'): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    
    loader.load(
      url,
      (gltf) => {
        const points = convertSceneToGaussianPoints(gltf.scene);
        resolve({ points, mesh: gltf.scene, format });
      },
      undefined,
      (error) => reject(new Error(`Failed to load ${format.toUpperCase()}: ${error}`))
    );
  });
}

/**
 * Load OBJ file
 */
async function loadOBJ(url: string): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    const loader = new OBJLoader();
    
    loader.load(
      url,
      (object) => {
        const points = convertSceneToGaussianPoints(object);
        resolve({ points, mesh: object, format: 'obj' });
      },
      undefined,
      (error) => reject(new Error(`Failed to load OBJ: ${error}`))
    );
  });
}

/**
 * Load FBX file
 */
async function loadFBX(url: string): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    const loader = new FBXLoader();
    
    loader.load(
      url,
      (object) => {
        const points = convertSceneToGaussianPoints(object);
        resolve({ points, mesh: object, format: 'fbx' });
      },
      undefined,
      (error) => reject(new Error(`Failed to load FBX: ${error}`))
    );
  });
}

/**
 * Load STL file
 */
async function loadSTL(url: string): Promise<LoadedModel> {
  return new Promise((resolve, reject) => {
    const loader = new STLLoader();
    
    loader.load(
      url,
      (geometry) => {
        const points = convertGeometryToGaussianPoints(geometry);
        resolve({ points, format: 'stl' });
      },
      undefined,
      (error) => reject(new Error(`Failed to load STL: ${error}`))
    );
  });
}

/**
 * Convert Three.js geometry to gaussian points
 */
function convertGeometryToGaussianPoints(geometry: THREE.BufferGeometry): GaussianPoint[] {
  const points: GaussianPoint[] = [];
  const positions = geometry.getAttribute('position');
  const colors = geometry.getAttribute('color');
  const normals = geometry.getAttribute('normal');
  
  // Sample points from geometry
  const sampleRate = Math.max(1, Math.floor(positions.count / 50000)); // Max 50k points
  
  for (let i = 0; i < positions.count; i += sampleRate) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    
    // Get color (or use default)
    let r = 0.7, g = 0.7, b = 0.7;
    if (colors) {
      r = colors.getX(i);
      g = colors.getY(i);
      b = colors.getZ(i);
    }
    
    // Get normal for orientation (if available)
    let rotation: [number, number, number, number] = [0, 0, 0, 1];
    if (normals) {
      const nx = normals.getX(i);
      const ny = normals.getY(i);
      const nz = normals.getZ(i);
      rotation = normalToQuaternion(nx, ny, nz);
    }
    
    points.push({
      position: [x, y, z],
      color: [r, g, b],
      scale: [0.01, 0.01, 0.01],
      rotation,
      opacity: 1.0,
      id: points.length
    });
  }
  
  console.log(`Converted geometry to ${points.length} gaussian points`);
  return points;
}

/**
 * Convert Three.js scene/group to gaussian points
 */
function convertSceneToGaussianPoints(object: THREE.Object3D): GaussianPoint[] {
  const points: GaussianPoint[] = [];
  
  object.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry) {
      const meshPoints = convertGeometryToGaussianPoints(child.geometry);
      
      // Apply mesh transform to points
      const worldMatrix = child.matrixWorld;
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      
      for (const point of meshPoints) {
        // Transform point position
        position.set(point.position[0], point.position[1], point.position[2]);
        position.applyMatrix4(worldMatrix);
        
        // Get world transform
        worldMatrix.decompose(position, quaternion, scale);
        
        points.push({
          position: [position.x, position.y, position.z],
          color: point.color,
          scale: [
            point.scale[0] * scale.x,
            point.scale[1] * scale.y,
            point.scale[2] * scale.z
          ],
          rotation: [quaternion.x, quaternion.y, quaternion.z, quaternion.w],
          opacity: point.opacity,
          id: points.length
        });
      }
    }
  });
  
  console.log(`Converted scene to ${points.length} gaussian points`);
  return points;
}

/**
 * Convert normal vector to quaternion
 */
function normalToQuaternion(nx: number, ny: number, nz: number): [number, number, number, number] {
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3(nx, ny, nz).normalize();
  const quaternion = new THREE.Quaternion();
  quaternion.setFromUnitVectors(up, normal);
  return [quaternion.x, quaternion.y, quaternion.z, quaternion.w];
}

/**
 * Export gaussian points to various formats
 */
export async function exportModel(
  points: GaussianPoint[],
  format: ModelFormat,
  filename: string
): Promise<void> {
  switch (format) {
    case 'ply':
      return exportPLY(points, filename);
    case 'obj':
      return exportOBJ(points, filename);
    case 'stl':
      return exportSTL(points, filename);
    default:
      throw new Error(`Export to ${format} not yet supported. Use PLY, OBJ, or STL.`);
  }
}

/**
 * Export to PLY format
 */
function exportPLY(points: GaussianPoint[], filename: string): void {
  let plyContent = `ply
format ascii 1.0
element vertex ${points.length}
property float x
property float y
property float z
property uchar red
property uchar green
property uchar blue
end_header
`;

  for (const point of points) {
    const r = Math.floor(point.color[0] * 255);
    const g = Math.floor(point.color[1] * 255);
    const b = Math.floor(point.color[2] * 255);
    plyContent += `${point.position[0]} ${point.position[1]} ${point.position[2]} ${r} ${g} ${b}\n`;
  }

  downloadFile(plyContent, filename, 'text/plain');
}

/**
 * Export to OBJ format
 */
function exportOBJ(points: GaussianPoint[], filename: string): void {
  let objContent = `# OBJ file exported from GSplat
# ${points.length} vertices
`;

  for (const point of points) {
    objContent += `v ${point.position[0]} ${point.position[1]} ${point.position[2]}\n`;
  }

  downloadFile(objContent, filename, 'text/plain');
}

/**
 * Export to STL format (binary)
 */
function exportSTL(points: GaussianPoint[], filename: string): void {
  // Create triangles from points (simplified - each point becomes a tiny triangle)
  const triangleCount = points.length;
  const buffer = new ArrayBuffer(84 + triangleCount * 50);
  const view = new DataView(buffer);
  
  // Header (80 bytes)
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, 0);
  }
  
  // Triangle count
  view.setUint32(80, triangleCount, true);
  
  let offset = 84;
  
  for (const point of points) {
    const [x, y, z] = point.position;
    const size = 0.01;
    
    // Normal (0, 1, 0)
    view.setFloat32(offset, 0, true);
    view.setFloat32(offset + 4, 1, true);
    view.setFloat32(offset + 8, 0, true);
    
    // Triangle vertices (tiny triangle)
    view.setFloat32(offset + 12, x, true);
    view.setFloat32(offset + 16, y, true);
    view.setFloat32(offset + 20, z, true);
    
    view.setFloat32(offset + 24, x + size, true);
    view.setFloat32(offset + 28, y, true);
    view.setFloat32(offset + 32, z, true);
    
    view.setFloat32(offset + 36, x, true);
    view.setFloat32(offset + 40, y, true);
    view.setFloat32(offset + 44, z + size, true);
    
    // Attribute byte count
    view.setUint16(offset + 48, 0, true);
    
    offset += 50;
  }
  
  const blob = new Blob([buffer], { type: 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Helper to download text file
 */
function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

