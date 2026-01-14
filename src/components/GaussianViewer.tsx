import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { GaussianPoint } from '../utils/plyLoader';

interface GaussianViewerProps {
  points: GaussianPoint[];
  selectedPoints: Set<number>;
  onPointsSelected: (ids: number[]) => void;
  editMode: 'erase' | 'paint' | null;
}

export const GaussianViewer: React.FC<GaussianViewerProps> = ({
  points,
  selectedPoints,
  onPointsSelected,
  editMode,
}) => {
  const [isInteracting, setIsInteracting] = useState(false);
  const [cameraSettings, setCameraSettings] = useState<{
    position: [number, number, number];
    target: [number, number, number];
  } | null>(null);

  // Calculate optimal camera position based on model bounds
  useEffect(() => {
    if (points.length === 0) return;

    // Calculate bounding box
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

    // Calculate center and size
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    const centerZ = (minZ + maxZ) / 2;

    const sizeX = maxX - minX;
    const sizeY = maxY - minY;
    const sizeZ = maxZ - minZ;
    const maxSize = Math.max(sizeX, sizeY, sizeZ);

    // Position camera to fit the model
    const distance = maxSize * 2;
    const cameraPos: [number, number, number] = [
      centerX + distance * 0.5,
      centerY + distance * 0.5,
      centerZ + distance
    ];

    console.log('Model bounds:', { minX, maxX, minY, maxY, minZ, maxZ });
    console.log('Center:', { centerX, centerY, centerZ });
    console.log('Size:', maxSize);
    console.log('Camera position:', cameraPos);

    setCameraSettings({
      position: cameraPos,
      target: [centerX, centerY, centerZ]
    });
  }, [points]);

  if (!cameraSettings) {
    return (
      <div style={{ width: '100%', height: '100%', background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ color: '#666' }}>Loading...</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', background: '#000' }}>
      <Canvas camera={{ position: cameraSettings.position, fov: 60, near: 0.01, far: 10000 }}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[10, 10, 10]} intensity={0.8} />
        <directionalLight position={[-10, -10, -10]} intensity={0.5} />
        <directionalLight position={[10, -10, 10]} intensity={0.5} />
        <GaussianPoints
          points={points}
          selectedPoints={selectedPoints}
          onPointsSelected={onPointsSelected}
          editMode={editMode}
          onInteractionChange={setIsInteracting}
        />
        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          enabled={!isInteracting}
          target={cameraSettings.target}
        />
      </Canvas>
    </div>
  );
};

interface GaussianPointsProps {
  points: GaussianPoint[];
  selectedPoints: Set<number>;
  onPointsSelected: (ids: number[]) => void;
  editMode: 'erase' | 'paint' | null;
  onInteractionChange: (isInteracting: boolean) => void;
}

const GaussianPoints: React.FC<GaussianPointsProps> = ({
  points,
  selectedPoints,
  onPointsSelected,
  editMode,
  onInteractionChange,
}) => {
  const meshRef = useRef<THREE.Points>(null);
  const { camera, gl, raycaster } = useThree();
  const [isPointerDown, setIsPointerDown] = useState(false);
  const lassoPoints = useRef<THREE.Vector2[]>([]);

  // Configure raycaster for point clouds - more sensitive for smaller points
  useEffect(() => {
    raycaster.params.Points.threshold = 0.5; // Increased for better picking
  }, [raycaster]);

  // Calculate dynamic brush size based on camera distance
  const getDynamicBrushSize = () => {
    const cameraPosition = new THREE.Vector3();
    camera.getWorldPosition(cameraPosition);
    
    // Calculate bounding sphere to get model center and size
    const geometry = meshRef.current?.geometry;
    const center = geometry?.boundingSphere?.center || new THREE.Vector3(0, 0, 0);
    const radius = geometry?.boundingSphere?.radius || 1;
    
    // Distance from camera to model center
    const distance = cameraPosition.distanceTo(center);
    
    // Brush size should be proportional to model size and camera distance
    // Larger models need larger brushes
    const baseBrushSize = radius * 0.15; // 15% of model radius
    const distanceFactor = distance / (radius * 3); // Normalized distance
    const brushSize = baseBrushSize * distanceFactor;
    
    // Clamp to reasonable values relative to model size
    const minBrush = radius * 0.05;
    const maxBrush = radius * 0.5;
    
    return Math.max(minBrush, Math.min(brushSize, maxBrush));
  };

  useEffect(() => {
    if (!meshRef.current) return;

    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(points.length * 3);
    const colors = new Float32Array(points.length * 3);
    const sizes = new Float32Array(points.length);

    points.forEach((point, i) => {
      positions[i * 3] = point.position[0];
      positions[i * 3 + 1] = point.position[1];
      positions[i * 3 + 2] = point.position[2];

      // Highlight selected points with orange color
      if (selectedPoints.has(point.id)) {
        colors[i * 3] = 1.0; // Orange
        colors[i * 3 + 1] = 0.42;
        colors[i * 3 + 2] = 0.21;
      } else {
        colors[i * 3] = point.color[0];
        colors[i * 3 + 1] = point.color[1];
        colors[i * 3 + 2] = point.color[2];
      }

      // Simple uniform size for all points
      sizes[i] = 1;
    });

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    // Compute bounding sphere for proper camera positioning
    geometry.computeBoundingSphere();

    meshRef.current.geometry = geometry;
    
    console.log(`Rendering ${points.length} points`);
  }, [points, selectedPoints]);

  const handlePointerMove = (event: PointerEvent) => {
    if (!isPointerDown || !editMode || !meshRef.current) return;

    const rect = gl.domElement.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    const mouse = new THREE.Vector2(x, y);
    raycaster.setFromCamera(mouse, camera);

    const intersects = raycaster.intersectObject(meshRef.current);
    
    if (intersects.length > 0 && intersects[0].index !== undefined) {
      const intersectPoint = intersects[0].point;
      
      // Get dynamic brush size based on zoom level
      const brushSize = getDynamicBrushSize();
      const brushSizeSq = brushSize * brushSize; // Use squared distance for performance

      // Find points within brush radius (optimized)
      const selectedIds: number[] = [];
      for (let i = 0; i < points.length; i++) {
        const point = points[i];
        const dx = point.position[0] - intersectPoint.x;
        const dy = point.position[1] - intersectPoint.y;
        const dz = point.position[2] - intersectPoint.z;
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < brushSizeSq) {
          selectedIds.push(point.id);
        }
      }

      if (selectedIds.length > 0) {
        console.log(`${editMode} mode: affecting ${selectedIds.length} points (brush size: ${brushSize.toFixed(3)})`);
        onPointsSelected(selectedIds);
      }
    }
  };

  const handlePointerDown = () => {
    if (editMode) {
      setIsPointerDown(true);
      onInteractionChange(true);
      console.log('Eraser activated - pointer down');
    }
    lassoPoints.current = [];
  };

  const handlePointerUp = () => {
    setIsPointerDown(false);
    onInteractionChange(false);
    lassoPoints.current = [];
  };

  useEffect(() => {
    const canvas = gl.domElement;
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointerup', handlePointerUp);

    return () => {
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isPointerDown, editMode, points]);

  return (
    <points ref={meshRef}>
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


