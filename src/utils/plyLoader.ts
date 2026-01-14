// PLY file loader for Gaussian Splats
// Parses .ply files containing gaussian splat data

export interface GaussianPoint {
  position: [number, number, number];
  color: [number, number, number];
  scale: [number, number, number];
  rotation: [number, number, number, number];
  opacity: number;
  id: number;
}

export async function loadPLY(url: string): Promise<GaussianPoint[]> {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  const text = new TextDecoder().decode(arrayBuffer);

  // Parse PLY header
  const lines = text.split('\n');
  let vertexCount = 0;
  let headerEndIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('element vertex')) {
      vertexCount = parseInt(line.split(' ')[2]);
    }
    if (line === 'end_header') {
      headerEndIndex = i;
      break;
    }
  }

  // Parse binary data if available, otherwise parse ASCII
  const dataStart = lines.slice(0, headerEndIndex + 1).join('\n').length + 1;
  
  if (text.includes('format binary')) {
    return parseBinaryPLY(arrayBuffer, dataStart, vertexCount);
  } else {
    return parseASCIIPLY(lines.slice(headerEndIndex + 1), vertexCount);
  }
}

function parseASCIIPLY(dataLines: string[], count: number): GaussianPoint[] {
  const points: GaussianPoint[] = [];

  for (let i = 0; i < count && i < dataLines.length; i++) {
    const line = dataLines[i].trim();
    if (!line) continue;
    
    // Skip face data (lines starting with numbers > count indicate faces)
    if (line.match(/^\d+\s+\d+/)) break;

    const values = line.split(/\s+/).map(Number);
    if (values.length < 3) continue;

    // Detect format:
    // Gaussian splat: x, y, z, nx, ny, nz, f_dc_0, f_dc_1, f_dc_2, opacity, scale_0, scale_1, scale_2, rot_0, rot_1, rot_2, rot_3
    // Standard mesh: x, y, z, [nx, ny, nz], [r, g, b]
    
    let color: [number, number, number];
    let scale: [number, number, number];
    let rotation: [number, number, number, number];
    let opacity: number;

    // If we have 14+ values, it's likely a gaussian splat format
    if (values.length >= 14) {
      // Gaussian splat format
      color = [
        Math.max(0, Math.min(1, values[6])),
        Math.max(0, Math.min(1, values[7])),
        Math.max(0, Math.min(1, values[8]))
      ];
      opacity = values[9] !== undefined ? Math.max(0, Math.min(1, values[9])) : 1.0;
      scale = [
        Math.abs(values[10] || 0.01),
        Math.abs(values[11] || 0.01),
        Math.abs(values[12] || 0.01)
      ];
      rotation = [
        values[13] || 0,
        values[14] || 0,
        values[15] || 0,
        values[16] !== undefined ? values[16] : 1
      ];
    } else {
      // Standard mesh format or simple point cloud
      const hasColor = values.length >= 6;
      color = hasColor
        ? [(values[3] || 128) / 255, (values[4] || 128) / 255, (values[5] || 128) / 255]
        : [Math.random() * 0.5 + 0.5, Math.random() * 0.5 + 0.5, Math.random() * 0.5 + 0.5];
      scale = [0.02, 0.02, 0.02];
      rotation = [0, 0, 0, 1];
      opacity = 1.0;
    }
    
    points.push({
      position: [values[0] || 0, values[1] || 0, values[2] || 0],
      color,
      scale,
      rotation,
      opacity,
      id: i,
    });
  }

  console.log(`Loaded ${points.length} points from PLY file`);
  return points;
}

function parseBinaryPLY(buffer: ArrayBuffer, offset: number, count: number): GaussianPoint[] {
  const points: GaussianPoint[] = [];
  const view = new DataView(buffer, offset);
  
  // Standard point cloud format: x, y, z (float32), r, g, b (uint8)
  const stride = 4 * 3 + 3; // 3 floats (12 bytes) + 3 bytes (RGB) = 15 bytes per vertex
  let byteOffset = 0;

  // PERFORMANCE: Decimate points - only load every Nth point to prevent crash
  const decimation = count > 50000 ? 10 : (count > 20000 ? 5 : 1);
  
  for (let i = 0; i < count; i++) {
    if (byteOffset + stride > view.byteLength) break;

    // Read position (3 float32 values)
    const x = view.getFloat32(byteOffset, true);
    const y = view.getFloat32(byteOffset + 4, true);
    const z = view.getFloat32(byteOffset + 8, true);

    // Read color (3 uint8 values)
    const r = view.getUint8(byteOffset + 12) / 255;
    const g = view.getUint8(byteOffset + 13) / 255;
    const b = view.getUint8(byteOffset + 14) / 255;

    // Only keep every Nth point for performance
    if (i % decimation === 0) {
      points.push({
        position: [x, y, z],
        color: [r, g, b],
        scale: [0.01, 0.01, 0.01],
        rotation: [0, 0, 0, 1],
        opacity: 1.0,
        id: points.length,
      });
    }

    byteOffset += stride;
  }

  console.log(`Decimated ${count} points to ${points.length} points (1:${decimation})`);
  return points;
}

// Export PLY file
export function exportPLY(points: GaussianPoint[]): Blob {
  let plyContent = '';
  
  // Header
  plyContent += 'ply\n';
  plyContent += 'format ascii 1.0\n';
  plyContent += `element vertex ${points.length}\n`;
  plyContent += 'property float x\n';
  plyContent += 'property float y\n';
  plyContent += 'property float z\n';
  plyContent += 'property float red\n';
  plyContent += 'property float green\n';
  plyContent += 'property float blue\n';
  plyContent += 'property float scale_x\n';
  plyContent += 'property float scale_y\n';
  plyContent += 'property float scale_z\n';
  plyContent += 'property float rot_x\n';
  plyContent += 'property float rot_y\n';
  plyContent += 'property float rot_z\n';
  plyContent += 'property float rot_w\n';
  plyContent += 'property float opacity\n';
  plyContent += 'end_header\n';

  // Data
  points.forEach(point => {
    plyContent += `${point.position[0]} ${point.position[1]} ${point.position[2]} `;
    plyContent += `${point.color[0] * 255} ${point.color[1] * 255} ${point.color[2] * 255} `;
    plyContent += `${point.scale[0]} ${point.scale[1]} ${point.scale[2]} `;
    plyContent += `${point.rotation[0]} ${point.rotation[1]} ${point.rotation[2]} ${point.rotation[3]} `;
    plyContent += `${point.opacity}\n`;
  });

  return new Blob([plyContent], { type: 'text/plain' });
}

