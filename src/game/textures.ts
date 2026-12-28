import * as THREE from 'three';

export function createBuildingFacadeTexture(maxAnisotropy: number, baseHex: string, windowHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle horizontal concrete bands
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let y = 0; y < 128; y += 16) {
    ctx.fillRect(0, y, 128, 2);
  }

  // Crisp architectural windows
  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 10 + col * 29;
      const wy = 8 + row * 20;
      ctx.fillStyle = windowHex;
      ctx.fillRect(wx, wy, 18, 12);
      ctx.fillStyle = 'rgba(255,245,220,0.28)';
      ctx.fillRect(wx + 2, wy + 2, 6, 4);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createCityGroundTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Warm urban Bangkok terracotta/slate block base
  ctx.fillStyle = '#999284';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle mottled stone grain
  for (let i = 0; i < 650; i++) {
    const x = (i * 73) % 256;
    const y = (i * 151) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,248,230,0.08)' : 'rgba(40,36,30,0.08)';
    ctx.fillRect(x, y, 3, 3);
  }

  // Asphalt perimeter road frame
  ctx.strokeStyle = 'rgba(48, 53, 60, 0.72)';
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 238);

  // Inner courtyard paving
  ctx.fillStyle = '#b4ab9a';
  ctx.fillRect(26, 26, 204, 204);

  // Cross-road dashes
  ctx.strokeStyle = 'rgba(235, 224, 194, 0.45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 12]);
  ctx.beginPath();
  ctx.moveTo(128, 28);
  ctx.lineTo(128, 228);
  ctx.moveTo(28, 128);
  ctx.lineTo(228, 128);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createWaterBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 120; i++) {
    const x = (i * 59) % 256;
    const y = (i * 37) % 256;
    const w = 24 + (i % 4) * 12;
    const h = 4 + (i % 3) * 2;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, w * 0.5);
    grad.addColorStop(0, 'rgba(215,215,215,0.45)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, y - h, w * 2, h * 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 5);
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

export function createConcreteBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const x = (i * 41) % 128;
    const y = (i * 97) % 128;
    ctx.fillStyle = i % 2 === 0 ? '#969696' : '#6c6c6c';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}
