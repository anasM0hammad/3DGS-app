import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { GaussianViewer } from '../components/GaussianViewer';
import { loadPLY } from '../utils/plyLoader';
import { loadModel as loadModelFile, type ModelFormat } from '../utils/modelLoader';
import type { GaussianPoint } from '../utils/plyLoader';
import './EditorScreen.css';

export const EditorScreen: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { videoPath, generatedPoints, modelFile, modelType } = location.state || {};

  const [points, setPoints] = useState<GaussianPoint[]>([]);
  const [selectedPoints, setSelectedPoints] = useState<Set<number>>(new Set());
  const [eraserActive, setEraserActive] = useState(false);
  const [paintActive, setPaintActive] = useState(false);
  const [paintColor, setPaintColor] = useState<[number, number, number]>([1, 0.42, 0.21]); // Orange
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<GaussianPoint[][]>([]);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Log for debugging
  console.log('Editor loaded with:', { 
    videoPath, 
    hasGeneratedPoints: !!generatedPoints,
    hasModelFile: !!modelFile,
    modelType
  });

  useEffect(() => {
    if (generatedPoints && generatedPoints.length > 0) {
      // Use generated points from video processing
      console.log(`Loading ${generatedPoints.length} generated points`);
      setPoints(generatedPoints);
      setHistory([generatedPoints]);
      setLoading(false);
    } else if (modelFile && modelType) {
      // Load uploaded model file
      loadUploadedModel();
    } else {
      // Fallback to sample model
      loadModel();
    }
  }, [generatedPoints, modelFile, modelType]);

  const loadUploadedModel = async () => {
    try {
      setLoading(true);
      console.log(`Loading ${modelType.toUpperCase()} file...`);
      
      const loaded = await loadModelFile(modelFile, modelType as ModelFormat);
      
      if (loaded.points && loaded.points.length > 0) {
        console.log(`Successfully loaded ${loaded.points.length} points`);
        setPoints(loaded.points);
        setHistory([loaded.points]);
      } else {
        throw new Error('No points extracted from model');
      }
    } catch (error) {
      console.error('Failed to load model:', error);
      alert(`Failed to load ${modelType.toUpperCase()} model: ${error}`);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const loadModel = async () => {
    try {
      setLoading(true);
      console.log('Loading PLY file...');
      // Load the sample PLY file from public folder
      const gaussianPoints = await loadPLY('/sample_model.ply');
      console.log(`Successfully loaded ${gaussianPoints.length} points`);
      setPoints(gaussianPoints);
      setHistory([gaussianPoints]);
    } catch (error) {
      console.error('Failed to load PLY:', error);
      alert('Failed to load 3D model. Please check the PLY file. Error: ' + error);
    } finally {
      setLoading(false);
    }
  };

  const handlePointsSelected = (ids: number[]) => {
    if (eraserActive) {
      // Eraser mode: immediately delete points
      if (ids.length === 0) return;
      
      const idsToRemove = new Set(ids);
      const newPoints = points.filter((point) => !idsToRemove.has(point.id));
      
      if (newPoints.length < points.length) {
        setHistory([...history, points]);
        setPoints(newPoints);
        console.log(`Erased ${points.length - newPoints.length} points. Remaining: ${newPoints.length}`);
      }
    } else if (paintActive) {
      // Paint mode: change color of points
      if (ids.length === 0) return;
      
      const idsToPaint = new Set(ids);
      const newPoints = points.map((point) => {
        if (idsToPaint.has(point.id)) {
          return {
            ...point,
            color: [...paintColor] as [number, number, number]
          };
        }
        return point;
      });
      
      setHistory([...history, points]);
      setPoints(newPoints);
      console.log(`Painted ${ids.length} points with color (${paintColor.map(c => Math.round(c * 255)).join(', ')})`);
    } else {
      // Select mode: add to selection (for delete button)
      setSelectedPoints((prev) => {
        const newSet = new Set(prev);
        ids.forEach((id) => newSet.add(id));
        return newSet;
      });
    }
  };

  const handleDelete = () => {
    if (selectedPoints.size === 0) return;

    const newPoints = points.filter((point) => !selectedPoints.has(point.id));
    setHistory([...history, points]);
    setPoints(newPoints);
    setSelectedPoints(new Set());
    console.log(`Deleted ${selectedPoints.size} selected points. Remaining: ${newPoints.length}`);
  };

  const handleClearSelection = () => {
    setSelectedPoints(new Set());
  };

  const handleUndo = () => {
    if (history.length > 1) {
      const previousState = history[history.length - 2];
      setPoints(previousState);
      setHistory(history.slice(0, -1));
      console.log(`Undo: Restored ${previousState.length} points`);
    }
  };

  const handleViewModel = () => {
    navigate('/viewer', { state: { points } });
  };

  const handleBack = () => {
    navigate('/');
  };

  const handleColorChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const hex = event.target.value;
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    setPaintColor([r, g, b]);
  };

  const handleExport = async (format: ModelFormat) => {
    try {
      const { exportModel } = await import('../utils/modelLoader');
      const filename = `model_${Date.now()}.${format}`;
      await exportModel(points, format, filename);
      console.log(`Exported model as ${filename}`);
      setShowExportMenu(false);
    } catch (error) {
      console.error('Export failed:', error);
      alert(`Failed to export model: ${error}`);
    }
  };

  if (loading) {
    return (
      <div className="editor-screen">
        <div className="editor-screen__loading">
          <p className="editor-screen__loading-text">Loading 3D model...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="editor-screen">
      <div className="editor-screen__header">
        <button className="editor-screen__back-btn" onClick={handleBack} aria-label="Back">
          ←
        </button>
        <h1 className="editor-screen__title">Editor</h1>
        <div className="editor-screen__info-text">
          {points.length} points {selectedPoints.size > 0 && `· ${selectedPoints.size} selected`}
        </div>
      </div>

      <div className="editor-screen__canvas">
        <GaussianViewer
          points={points}
          selectedPoints={selectedPoints}
          onPointsSelected={handlePointsSelected}
          editMode={eraserActive ? 'erase' : paintActive ? 'paint' : null}
        />
      </div>

      <div className="editor-screen__toolbar">
        <div className="editor-screen__tools">
          <button
            className={`editor-tool ${eraserActive ? 'editor-tool--active' : ''}`}
            onClick={() => {
              setEraserActive(!eraserActive);
              setPaintActive(false);
            }}
            title="Eraser (Click to toggle)"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 20H7L3 16l10-10 7 7v7z"/>
              <path d="M7 20l5-5"/>
            </svg>
          </button>

          <div className="editor-tool-group">
            <button
              className={`editor-tool ${paintActive ? 'editor-tool--active' : ''}`}
              onClick={() => {
                setPaintActive(!paintActive);
                setEraserActive(false);
                if (!paintActive) setShowColorPicker(true);
              }}
              title="Paint (Click to toggle)"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18.37 2.63 14 7l-1.59-1.59a2 2 0 0 0-2.82 0L8 7l9 9 1.59-1.59a2 2 0 0 0 0-2.82L17 10l4.37-4.37a2.12 2.12 0 1 0-3-3Z"/>
                <path d="M9 8c-2 3-4 3.5-7 4l8 10c2-1 6-5 6-7"/>
                <path d="M14.5 17.5 4.5 15"/>
              </svg>
            </button>
            {showColorPicker && (
              <div className="editor-color-picker">
                <input
                  type="color"
                  value={`#${Math.round(paintColor[0] * 255).toString(16).padStart(2, '0')}${Math.round(paintColor[1] * 255).toString(16).padStart(2, '0')}${Math.round(paintColor[2] * 255).toString(16).padStart(2, '0')}`}
                  onChange={handleColorChange}
                  onBlur={() => setTimeout(() => setShowColorPicker(false), 200)}
                />
              </div>
            )}
          </div>

          <button
            className="editor-tool"
            onClick={handleDelete}
            disabled={selectedPoints.size === 0}
            title="Delete Selected"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
              <line x1="10" y1="11" x2="10" y2="17"/>
              <line x1="14" y1="11" x2="14" y2="17"/>
            </svg>
          </button>

          <button
            className="editor-tool"
            onClick={handleUndo}
            disabled={history.length <= 1}
            title="Undo"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 7v6h6"/>
              <path d="M21 17a9 9 0 00-9-9 9 9 0 00-9 9"/>
            </svg>
          </button>

          <button
            className="editor-tool"
            onClick={handleClearSelection}
            disabled={selectedPoints.size === 0}
            title="Clear Selection"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="editor-screen__bottom-buttons">
          <div className="editor-screen__export-container">
            <button 
              className="editor-screen__export-btn editor-screen__export-btn--secondary" 
              onClick={() => setShowExportMenu(!showExportMenu)}
            >
              EXPORT
            </button>
            {showExportMenu && (
              <div className="editor-export-menu">
                <button onClick={() => handleExport('ply')}>PLY</button>
                <button onClick={() => handleExport('obj')}>OBJ</button>
                <button onClick={() => handleExport('stl')}>STL</button>
              </div>
            )}
          </div>
          <button className="editor-screen__export-btn" onClick={handleViewModel}>
            VIEW MODEL
          </button>
        </div>
      </div>
    </div>
  );
};

