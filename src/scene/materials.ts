import * as THREE from 'three';

export interface NightAwareMaterials {
  windowMats: THREE.MeshStandardMaterial[];
  warmLampBulbMat: THREE.MeshStandardMaterial;
  signSpotMat: THREE.MeshStandardMaterial;
  carHeadlightMat: THREE.MeshStandardMaterial;
  groundLightPoolMat: THREE.MeshBasicMaterial;
}

export function createProceduralTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createFootballPitchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    1024,
    768,
    (ctx, w, h) => {
      // Alternating mown grass stripes
      const stripeCount = 12;
      const stripeW = w / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#5ec737' : '#4fb82b';
        ctx.fillRect(i * stripeW, 0, stripeW + 1, h);
      }

      // Crisp white field markings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 8;
      const pad = 42;

      // Outer touchline
      ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

      // Halfway line
      ctx.beginPath();
      ctx.moveTo(w / 2, pad);
      ctx.lineTo(w / 2, h - pad);
      ctx.stroke();

      // Center circle & spot
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 92, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 10, 0, Math.PI * 2);
      ctx.fill();

      // Left penalty area & goal area
      ctx.strokeRect(pad, h / 2 - 150, 130, 300);
      ctx.strokeRect(pad, h / 2 - 75, 52, 150);

      // Right penalty area & goal area
      ctx.strokeRect(w - pad - 130, h / 2 - 150, 130, 300);
      ctx.strokeRect(w - pad - 52, h / 2 - 75, 52, 150);
    },
    maxAnisotropy,
  );
}

export function createRoadTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const tex = createProceduralTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#3b4252';
      ctx.fillRect(0, 0, w, h);

      // Subtle asphalt speckle
      for (let i = 0; i < 1400; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x, y, 2, 2);
      }

      // Edge shoulder lines
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(0, 12, w, 6);
      ctx.fillRect(0, h - 18, w, 6);

      // Dashed yellow centerline
      ctx.fillStyle = '#fbbf24';
      const dashW = 48;
      const gap = 36;
      for (let x = 16; x < w; x += dashW + gap) {
        ctx.fillRect(x, h / 2 - 4, dashW, 8);
      }
    },
    maxAnisotropy,
  );
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(14, 1);
  return tex;
}

export function createParkingAsphaltTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    512,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, w, h);

      // Parking stall lines (4 bays)
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 6;
      const slots = 4;
      const slotW = (w - 40) / slots;
      for (let i = 0; i <= slots; i++) {
        const x = 20 + i * slotW;
        ctx.beginPath();
        ctx.moveTo(x, 22);
        ctx.lineTo(x, h - 22);
        ctx.stroke();
      }
    },
    maxAnisotropy,
  );
}

export function createSchoolSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    1024,
    384,
    (ctx, w, h) => {
      // Rich warm brown signboard background with golden border
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#8b5a1e');
      grad.addColorStop(1, '#5c3a11');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 14;
      ctx.strokeRect(16, 16, w - 32, h - 32);

      // School name text
      ctx.fillStyle = '#fef3c7';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 64px "Kanit", "Noto Sans Thai", sans-serif';
      ctx.fillText('โรงเรียนวัดคลองสวน', w / 2, h * 0.4);

      ctx.fillStyle = '#fde68a';
      ctx.font = '600 50px "Kanit", "Noto Sans Thai", sans-serif';
      ctx.fillText('(พิบูลธรรมขันธ์)', w / 2, h * 0.68);
    },
    maxAnisotropy,
  );
}

export function createGateArchSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = '#fefce8';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.fillStyle = '#78350f';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 54px "Kanit", "Noto Sans Thai", sans-serif';
      ctx.fillText('ประตูโรงเรียน', w / 2, h / 2 + 2);
    },
    maxAnisotropy,
  );
}

export function createParkingSignTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#2563eb';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 16;
      ctx.strokeRect(12, 12, w - 24, h - 24);

      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 148px "Kanit", sans-serif';
      ctx.fillText('P', w / 2, h / 2 + 8);
    },
    maxAnisotropy,
  );
}

export function createThaiFlagTexture(maxAnisotropy: number): THREE.CanvasTexture {
  return createProceduralTexture(
    512,
    320,
    (ctx, w, h) => {
      // 6 equal units vertically: 1 red, 1 white, 2 dark blue, 1 white, 1 red
      const unit = h / 6;
      ctx.fillStyle = '#da291c';
      ctx.fillRect(0, 0, w, unit);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, unit, w, unit);
      ctx.fillStyle = '#241d4f';
      ctx.fillRect(0, unit * 2, w, unit * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, unit * 4, w, unit);
      ctx.fillStyle = '#da291c';
      ctx.fillRect(0, unit * 5, w, unit);
    },
    maxAnisotropy,
  );
}

export function createLightPoolTexture(): THREE.CanvasTexture {
  return createProceduralTexture(128, 128, (ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(255, 214, 110, 0.55)');
    grad.addColorStop(0.5, 'rgba(255, 195, 70, 0.22)');
    grad.addColorStop(1, 'rgba(255, 180, 50, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  });
}

export function createNightAwareMaterials(): NightAwareMaterials {
  const windowWarmMat = new THREE.MeshStandardMaterial({
    color: 0xbae6fd,
    roughness: 0.22,
    metalness: 0.15,
    emissive: new THREE.Color(0xffcf5c),
    emissiveIntensity: 0,
  });

  const windowAmberMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.25,
    metalness: 0.1,
    emissive: new THREE.Color(0xffb74d),
    emissiveIntensity: 0,
  });

  const warmLampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    roughness: 0.2,
    metalness: 0.0,
    emissive: new THREE.Color(0xffcc4d),
    emissiveIntensity: 0.05,
  });

  const signSpotMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    roughness: 0.3,
    metalness: 0.1,
    emissive: new THREE.Color(0xffe082),
    emissiveIntensity: 0,
  });

  const carHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.15,
    metalness: 0.1,
    emissive: new THREE.Color(0xfff59d),
    emissiveIntensity: 0,
  });

  const groundLightPoolMat = new THREE.MeshBasicMaterial({
    map: createLightPoolTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  return {
    windowMats: [windowWarmMat, windowAmberMat],
    warmLampBulbMat,
    signSpotMat,
    carHeadlightMat,
    groundLightPoolMat,
  };
}
