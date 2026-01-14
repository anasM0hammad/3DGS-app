import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { exportModel } from '../utils/modelLoader';
import type { GaussianPoint } from '../utils/plyLoader';
import './ViewerScreen.css';

export const ViewerScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { points } = (location.state as { points: GaussianPoint[] }) || { points: [] };
  const [cameraSettings, setCameraSettings] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Calculate optimal camera position
  useEffect(() => {
    if (points.length === 0) return;

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (const point of points) {
      minX = Math.min(minX, point.position[0]);
      maxX = Math.max(maxX, point.position[0]);
      minY = Math.min(minY, point.position[1]);
      maxY = Math.max(maxY, point.position[1]);
      minZ = Math.min(minZ, point.position[2]);
      maxZ = Math.max(maxZ, point.position[2]);
    }

    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const centerZ = (minZ + maxZ) / 2;

    const sizeX = maxX - minX;
    const sizeY = maxY - minY;
    const sizeZ = maxZ - minZ;
    const maxSize = Math.max(sizeX, sizeY, sizeZ);

    const distance = maxSize * 2.5;
    const cameraPos: [number, number, number] = [
      centerX + distance * 0.5,
      centerY + distance * 0.3,
      centerZ + distance
    ];

    setCameraSettings({
      position: cameraPos,
      target: [centerX, centerY, centerZ]
    });
  }, [points]);

  const handleBack = () => {
    navigate('/editor', { state: { generatedPoints: points } });
  };

  const handleExport = async (format: 'ply' | 'obj' | 'stl') => {
    try {
      const filename = `model_${Date.now()}.${format}`;
      await exportModel(points, format, filename);
      console.log(`Exported as ${filename}`);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`Failed to export: ${error}`);
    }
  };

  if (!points || points.length === 0) {
    return (
      <div className="viewer-screen">
        <div className="viewer-screen__error">
          <p>No model data available</p>
          <button onClick={() => navigate('/')}>Go Home</button>
        </div>
      </div>
    );
  }

  if (!cameraSettings) {
    return (
      <div className="viewer-screen">
        <div className="viewer-screen__loading">
          <p style={{ color: '#666' }}>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="viewer-screen">
      <div className="viewer-screen__header">
        <button className="viewer-screen__back-btn" onClick={handleBack} aria-label="Back to Editor">
          ←
        </button>
        <h1 className="viewer-screen__title">Preview</h1>
        <div className="viewer-screen__info-text">
          {points.length} points
        </div>
      </div>

      <div className="viewer-screen__canvas">
        <Canvas camera={{ position: cameraSettings.position, fov: 60, near: 0.01, far: 10000 }}>
          <ambientLight intensity={1.2} />
          <directionalLight position={[10, 10, 10]} intensity={0.8} />
          <directionalLight position={[-10, -10, -10]} intensity={0.5} />
          <directionalLight position={[10, -10, 10]} intensity={0.5} />
          <ModelPoints points={points} />
          <OrbitControls
            enableDamping
            dampingFactor={0.05}
            minDistance={0.1}
            maxDistance={1000}
            target={cameraSettings.target}
          />
        </Canvas>
      </div>

      <div className="viewer-screen__footer">
        <div className="viewer-screen__export-container">
          <button 
            className="viewer-screen__export-btn" 
            onClick={() => setShowExportMenu(!showExportMenu)}
          >
            EXPORT MODEL
          </button>
          {showExportMenu && (
            <div className="viewer-export-menu">
              <button onClick={() => handleExport('ply')}>PLY</button>
              <button onClick={() => handleExport('obj')}>OBJ</button>
              <button onClick={() => handleExport('stl')}>STL</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface ModelPointsProps {
  points: GaussianPoint[];
}

const ModelPoints: React.FC<ModelPointsProps> = ({ points }) => {
  const geometry = React.useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(points.length * 3);
    const colors = new Float32Array(points.length * 3);
    const sizes = new Float32Array(points.length);

    points.forEach((point, i) => {
      positions[i * 3] = point.position[0];
      positions[i * 3 + 1] = point.position[1];
      positions[i * 3 + 2] = point.position[2];

      colors[i * 3] = point.color[0];
      colors[i * 3 + 1] = point.color[1];
      colors[i * 3 + 2] = point.color[2];

      // Simple uniform size
      sizes[i] = 1;
    });

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    geo.computeBoundingSphere();

    console.log(`Viewer: Rendering ${points.length} points`);
    if (geo.boundingSphere) {
      console.log('Viewer bounding sphere radius:', geo.boundingSphere.radius);
    }
    return geo;
  }, [points]);

  return (
    <points geometry={geometry}>
      <pointsMaterial
        size={0.08}
        vertexColors
        sizeAttenuation={true}
        transparent={false}
        depthWrite={true}
        depthTest={true}
      />
    </points>
  );
};

