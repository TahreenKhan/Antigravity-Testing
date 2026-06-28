/* ==========================================================================
   Cinematic Floating 3D Island - Script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initBackgroundStars();
  initIslandEngine();
});

/* ==========================================================================
   1. Canvas Starfield & Volumetric Fog Particles
   ========================================================================== */
function initBackgroundStars() {
  const canvas = document.getElementById('stars-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let stars = [];
  let fog = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Background drifting star class
  class Star {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = Math.random() * -20;
      this.size = Math.random() * 1.5 + 0.3;
      this.speedY = Math.random() * 0.08 + 0.04;
      this.speedX = Math.random() * 0.04 - 0.02;
      this.alpha = Math.random() * 0.6 + 0.2;
    }

    update() {
      this.y += this.speedY;
      this.x += this.speedX;

      if (this.y > canvas.height || this.x < 0 || this.x > canvas.width) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${this.alpha})`;
      ctx.fill();
    }
  }

  // Volumetric low-lying fog clouds
  class FogCloud {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height + Math.random() * 100;
      this.size = Math.random() * 60 + 50; // large blurred particles
      this.speedY = -(Math.random() * 0.15 + 0.08);
      this.speedX = Math.random() * 0.1 - 0.05;
      this.alpha = 0;
      this.maxAlpha = Math.random() * 0.08 + 0.02;
    }

    update() {
      this.y += this.speedY;
      this.x += this.speedX;

      if (this.alpha < this.maxAlpha) {
        this.alpha += 0.001;
      }

      if (this.y < -this.size * 2) {
        this.reset();
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
      grad.addColorStop(0, `rgba(0, 242, 254, ${this.alpha})`);
      grad.addColorStop(1, 'transparent');
      
      ctx.fillStyle = grad;
      ctx.fill();
    }
  }

  // Initialize starfield and fog arrays
  const starCount = Math.min(100, Math.floor((canvas.width * canvas.height) / 12000));
  for (let i = 0; i < starCount; i++) {
    stars.push(new Star());
  }

  const fogCount = Math.min(15, Math.floor(canvas.width / 150));
  for (let i = 0; i < fogCount; i++) {
    fog.push(new FogCloud());
  }

  function render() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < stars.length; i++) {
      stars[i].update();
      stars[i].draw();
    }

    for (let i = 0; i < fog.length; i++) {
      fog[i].update();
      fog[i].draw();
    }

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

/* ==========================================================================
   2. Interactive 3D Island Engine
   ========================================================================== */
function initIslandEngine() {
  const roomChamber = document.getElementById('3d-chamber');
  const islandNode = document.getElementById('island-node');
  const windRotors = document.getElementById('wind-rotors');
  const moonNode = document.getElementById('moon-node');

  // Interactive Panel DOM bindings
  const panelContainer = document.getElementById('panel-container');
  const panels = document.querySelectorAll('.info-panel');
  const buildings = document.querySelectorAll('.building');
  const closeBtns = document.querySelectorAll('.panel-close-btn');

  // Controls UI bindings
  const btnToggleTime = document.getElementById('btn-toggle-time');
  const btnResetView = document.getElementById('btn-reset-view');
  const cycleLabel = document.getElementById('cycle-label');
  const zoomText = document.getElementById('zoom-readout');

  if (!roomChamber || !islandNode || !windRotors) return;

  // Config bounds
  const config = {
    minZ: -450, // zoom limits
    maxZ: 500,
    zoomSensitivity: 0.8 // scroll steps scale
  };

  // State tracker
  const state = {
    // Parallax room rotation coordinates
    normMouseX: 0,
    normMouseY: 0,
    currentMouseX: 0,
    currentMouseY: 0,

    // Scroll zoom coordinates
    targetChamberZ: 0,
    currentChamberZ: 0,

    // Continuous float cycles
    time: 0,
    rotorAngle: 0,

    // Day/Night transitions
    dayTime: 1.5, // starts at day transition midpoint
    isTimeFlowing: true,
    themeProgress: 1.0, // lerps 0 (night) to 1 (day)

    focusedBuilding: null
  };

  // A. Mouse move listener for 3D Camera Parallax
  window.addEventListener('mousemove', (e) => {
    state.normMouseX = (e.clientX / window.innerWidth) - 0.5;
    state.normMouseY = (e.clientY / window.innerHeight) - 0.5;
  });

  document.addEventListener('mouseleave', () => {
    state.normMouseX = 0;
    state.normMouseY = 0;
  });

  if (btnResetView) {
    btnResetView.addEventListener('click', () => {
      state.normMouseX = 0;
      state.normMouseY = 0;
      state.currentMouseX = 0;
      state.currentMouseY = 0;
      state.targetChamberZ = 0;
    });
  }

  // B. Scroll-to-Zoom Listener
  window.addEventListener('wheel', (e) => {
    state.targetChamberZ -= e.deltaY * config.zoomSensitivity;
    // Lock values to safety bounds
    state.targetChamberZ = Math.max(config.minZ, Math.min(config.maxZ, state.targetChamberZ));
  }, { passive: true });

  // C. Day/Night manually steps forward
  if (btnToggleTime) {
    btnToggleTime.addEventListener('click', () => {
      // Fast forward time step
      state.dayTime += Math.PI * 0.4;
      btnToggleTime.style.pointerEvents = 'none';
      btnToggleTime.style.opacity = '0.6';
      
      setTimeout(() => {
        btnToggleTime.style.pointerEvents = 'all';
        btnToggleTime.style.opacity = '1';
      }, 1500);
    });
  }

  // D. Building Select Breakout State Machine
  buildings.forEach(building => {
    building.addEventListener('click', () => {
      const target = building.getAttribute('data-target');
      const targetPanel = document.getElementById(`panel-${target}`);

      // Clear previous focused items
      panels.forEach(p => p.classList.remove('active-panel'));
      buildings.forEach(b => b.classList.remove('focused-bld'));

      state.focusedBuilding = building;
      islandNode.classList.add('has-focused-building');
      building.classList.add('focused-bld');

      if (targetPanel) {
        targetPanel.classList.add('active-panel');
      }
    });
  });

  // Panel Close buttons return stage
  closeBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      panels.forEach(p => p.classList.remove('active-panel'));
      buildings.forEach(b => b.classList.remove('focused-bld'));
      islandNode.classList.remove('has-focused-building');
      state.focusedBuilding = null;
    });
  });

  // Linear Interpolation helper
  function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }

  // E. 3D Island Rendering & Physics Tick Loop
  function tick() {
    state.time += 0.01;

    // 1. Wind Turbine spin rotor head
    state.rotorAngle += 2.4;
    windRotors.style.transform = `rotateZ(${state.rotorAngle % 360}deg)`;

    // 2. Camera Parallax & Zoom (smooth lerp values)
    state.currentMouseX += (state.normMouseX - state.currentMouseX) * 0.08;
    state.currentMouseY += (state.normMouseY - state.currentMouseY) * 0.08;
    state.currentChamberZ += (state.targetChamberZ - state.currentChamberZ) * 0.08;

    // Soft camera bobbing drifts (sinus floats)
    const driftX = Math.sin(state.time * 0.4) * 2;
    const driftY = Math.cos(state.time * 0.35) * 3;

    const rotX = state.currentMouseY * -26 + 15 + driftX; // base pitch 15deg
    const rotY = state.currentMouseX * 32 + driftY;

    roomChamber.style.setProperty('--chamber-rot-x', `${rotX.toFixed(2)}deg`);
    roomChamber.style.setProperty('--chamber-rot-y', `${rotY.toFixed(2)}deg`);
    roomChamber.style.setProperty('--chamber-z', `${state.currentChamberZ.toFixed(2)}px`);

    // Update Zoom telemetry display percentage
    if (zoomText) {
      const zoomPct = Math.round(((state.currentChamberZ - config.minZ) / (config.maxZ - config.minZ)) * 100);
      zoomText.textContent = `ZOOM: ${zoomPct}%`;
    }

    // 3. Day/Night transition cycle calculation
    if (state.isTimeFlowing) {
      state.dayTime += 0.0008; // slow continuous progression
    }
    // Sine wave maps time to [0 = Night to 1 = Day]
    state.themeProgress = (Math.sin(state.dayTime) + 1.0) / 2.0;

    // Lerp RGB colors of sky gradients
    // Night Sky 1: [2, 2, 6] -> Day Sky 1: [80, 133, 165]
    const r1 = Math.round(lerp(2, 80, state.themeProgress));
    const g1 = Math.round(lerp(2, 133, state.themeProgress));
    const b1 = Math.round(lerp(6, 165, state.themeProgress));

    // Night Sky 2: [12, 12, 24] -> Day Sky 2: [143, 193, 227]
    const r2 = Math.round(lerp(12, 143, state.themeProgress));
    const g2 = Math.round(lerp(12, 193, state.themeProgress));
    const b2 = Math.round(lerp(24, 227, state.themeProgress));

    document.documentElement.style.setProperty('--sky-color-1', `rgb(${r1}, ${g1}, ${b1})`);
    document.documentElement.style.setProperty('--sky-color-2', `rgb(${r2}, ${g2}, ${b2})`);

    // Moon visibility & Lake glow overlays drive off night cycle
    if (moonNode) {
      // Fade moon down during the day (themeProgress is 1)
      const moonOpacity = lerp(0.9, 0.05, state.themeProgress);
      moonNode.style.opacity = moonOpacity.toFixed(3);
    }

    // Update Telemetry banner label
    if (cycleLabel) {
      cycleLabel.textContent = state.themeProgress > 0.5 ? "DAYTIME SYNC MATRIX" : "NIGHTTIME VOID SCAN";
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
