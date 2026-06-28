/* ==========================================================================
   3D Control Room Command Center - Script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initTelemetryClock();
  const particleController = initStageCanvas();
  init3DControlRoom(particleController);
});

/* ==========================================================================
   1. HUD Telemetry Clock & Counters
   ========================================================================== */
function initTelemetryClock() {
  const clockEl = document.getElementById('hud-clock');
  if (!clockEl) return;

  function updateClock() {
    const now = new Date();
    const h = String(now.getUTCHours()).padStart(2, '0');
    const m = String(now.getUTCMinutes()).padStart(2, '0');
    const s = String(now.getUTCSeconds()).padStart(2, '0');
    clockEl.textContent = `${h}:${m}:${s} UTC`;
  }
  updateClock();
  setInterval(updateClock, 1000);
}

/* ==========================================================================
   2. Canvas Background & Shockwave Particles
   ========================================================================== */
function initStageCanvas() {
  const canvas = document.getElementById('stage-canvas');
  if (!canvas) return null;

  const ctx = canvas.getContext('2d');
  let particles = [];
  let shockwaves = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  // Background Ambient Dust Particles
  class AmbientDust {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height + Math.random() * 20;
      this.z = Math.random() * 400 - 200; // depth coordinate [-200 to +200]
      this.size = Math.random() * 2.0 + 0.4;
      this.speedY = -(Math.random() * 0.4 + 0.15);
      this.speedX = Math.random() * 0.2 - 0.1;
      this.alpha = 0;
      this.maxAlpha = Math.random() * 0.25 + 0.05;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      if (this.alpha < this.maxAlpha) this.alpha += 0.005;

      if (this.y < -10 || this.x < -10 || this.x > canvas.width + 10) {
        this.reset();
      }
    }

    draw(projX, projY) {
      // Perspective calculations to scale size based on depth Z
      const scale = 300 / (300 + this.z); // Perspective factor
      const screenX = projX + (this.x - projX) * scale;
      const screenY = projY + (this.y - projY) * scale;
      const size = this.size * scale;
      const blur = Math.max(0, Math.min(6, Math.abs(this.z) / 40)); // lens blur

      if (screenX < 0 || screenX > canvas.width || screenY < 0 || screenY > canvas.height) return;

      ctx.beginPath();
      ctx.arc(screenX, screenY, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0, 242, 254, ${this.alpha})`;
      if (blur > 1) {
        ctx.shadowBlur = blur * 2;
        ctx.shadowColor = 'rgba(0, 242, 254, 0.4)';
      } else {
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
  }

  // Shockwave blast particles radiating from center sphere
  class ShockParticle {
    constructor(cx, cy) {
      this.cx = cx;
      this.cy = cy;
      this.x = cx;
      this.y = cy;
      this.angle = Math.random() * Math.PI * 2;
      this.speed = Math.random() * 4.5 + 2.5;
      this.size = Math.random() * 3.5 + 1.5;
      this.color = Math.random() < 0.6 ? '0, 242, 254' : '139, 92, 246'; // Cyan or Purple
      this.alpha = 0.95;
      this.decay = Math.random() * 0.015 + 0.015;
    }

    update() {
      this.x += Math.cos(this.angle) * this.speed;
      this.y += Math.sin(this.angle) * this.speed;
      this.speed *= 0.96; // decelerating friction
      this.alpha -= this.decay;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${this.alpha})`;
      ctx.shadowBlur = 8;
      ctx.shadowColor = `rgba(${this.color}, ${this.alpha})`;
      ctx.fill();
    }
  }

  // Holographic Core Orbiting Particles
  class CoreOrbitParticle {
    constructor() {
      this.angle = Math.random() * Math.PI * 2;
      this.radiusX = Math.random() * 90 + 55; // orbit radius X
      this.radiusY = Math.random() * 32 + 16;  // orbit radius Y (squashed to look tilted)
      this.speed = (Math.random() * 0.02 + 0.01) * (Math.random() < 0.5 ? 1 : -1);
      this.size = Math.random() * 1.5 + 0.6;
      this.z = Math.random() * 100 - 50;
      this.color = Math.random() < 0.65 ? '0, 242, 254' : '139, 92, 246';
      this.alpha = Math.random() * 0.5 + 0.35;
    }

    update() {
      this.angle += this.speed;
      this.z = Math.sin(this.angle) * 50;
    }

    draw(projX, projY) {
      const xOffset = Math.cos(this.angle) * this.radiusX;
      const yOffset = Math.sin(this.angle) * this.radiusY;
      
      const scale = 300 / (300 + this.z);
      const screenX = projX + xOffset * scale;
      const screenY = projY + yOffset * scale;
      const size = this.size * scale;

      ctx.beginPath();
      ctx.arc(screenX, screenY, size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${this.alpha * scale})`;
      ctx.fill();
    }
  }

  // Initialize background ambient dust and core orbiters
  const dustCount = Math.min(80, Math.floor((canvas.width * canvas.height) / 18000));
  for (let i = 0; i < dustCount; i++) {
    particles.push(new AmbientDust());
  }

  let orbitParticles = [];
  for (let i = 0; i < 22; i++) {
    orbitParticles.push(new CoreOrbitParticle());
  }

  function renderLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.shadowBlur = 0;

    const projX = canvas.width / 2;
    const projY = canvas.height / 2;

    // Render Ambient Dust
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw(projX, projY);
    }

    // Render Core Orbit Trails
    for (let i = 0; i < orbitParticles.length; i++) {
      orbitParticles[i].update();
      orbitParticles[i].draw(projX, projY);
    }

    // Render active Shockwave Blast Particles
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      shockwaves[i].update();
      shockwaves[i].draw();
      if (shockwaves[i].alpha <= 0) {
        shockwaves.splice(i, 1);
      }
    }

    // Draw occasional electrical sparks around the center core
    if (Math.random() < 0.09) {
      const sx = projX + (Math.random() * 50 - 25);
      const sy = projY + (Math.random() * 50 - 25);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      const steps = 3;
      let lx = sx;
      let ly = sy;
      for (let s = 0; s < steps; s++) {
        lx += Math.random() * 20 - 10;
        ly += Math.random() * 20 - 10;
        ctx.lineTo(lx, ly);
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 1.2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = 'rgba(0, 242, 254, 0.85)';
      ctx.stroke();
    }

    requestAnimationFrame(renderLoop);
  }
  requestAnimationFrame(renderLoop);

  return {
    triggerBlast: () => {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      for (let i = 0; i < 30; i++) {
        shockwaves.push(new ShockParticle(cx, cy));
      }
    }
  };
}

/* ==========================================================================
   3. 3D Chamber Interaction Engine
   ========================================================================== */
function init3DControlRoom(particleController) {
  const room = document.getElementById('3d-room');
  const core = document.getElementById('core-node');
  const shockwave = document.getElementById('shockwave');
  const orbitContainer = document.getElementById('orbit-container');
  const cards = document.querySelectorAll('.carousel-card');
  const beams = document.querySelectorAll('.deck-beam');
  const btnOverload = document.getElementById('btn-overload');
  const btnResetRot = document.getElementById('btn-reset-rot');

  // Telemetry DOM indicators
  const tempEl = document.getElementById('core-temp');
  const valLat = document.getElementById('val-lat');
  const valLon = document.getElementById('val-lon');

  if (!room || !orbitContainer || cards.length === 0) return;

  // Configuration metrics
  const config = {
    cardCount: cards.length,
    angleStep: 360 / cards.length,
    radiusX: 340,
    radiusZ: 340,
    orbitSpeedBase: 0.05, // auto rot degree increment
    dampFactor: 0.08 // mouse coordinate dampening
  };

  // State managers
  const state = {
    orbitRotationY: 0,
    targetOrbitRotationY: 0,
    orbitSpeed: config.orbitSpeedBase,
    
    // Parallax tracking
    normMouseX: 0,
    normMouseY: 0,
    currentMouseX: 0,
    currentMouseY: 0,
    targetChamberZ: 0,
    currentChamberZ: 0,

    focusedCard: null,
    isAnimatingFocus: false,
    tempBase: 328.4,
    tempCurrent: 328.4,
    
    time: 0
  };

  // Generate distinct card records tracking individual floats and focus interpolation
  const cardStates = Array.from(cards).map((_, idx) => ({
    baseAngle: idx * config.angleStep,
    hoverValue: 0,
    focusValue: 0,
    
    // local cursor card glare offsets
    targetTiltX: 0,
    targetTiltY: 0,
    currentTiltX: 0,
    currentTiltY: 0
  }));

  // A. Core Pulse Blast trigger
  function executeCorePulse() {
    shockwave.classList.remove('pulse-active');
    void shockwave.offsetWidth; // reflow override trigger
    shockwave.classList.add('pulse-active');

    // Simulate shockwave canvas particles
    if (particleController) {
      particleController.triggerBlast();
    }

    // Simulate thermal temp spikes
    state.tempCurrent = state.tempBase + Math.random() * 200 + 100;
  }

  if (core) {
    core.addEventListener('click', executeCorePulse);
  }

  if (btnOverload) {
    btnOverload.addEventListener('click', () => {
      executeCorePulse();
      // Simulate multiple pulses
      setTimeout(executeCorePulse, 350);
      setTimeout(executeCorePulse, 700);
    });
  }

  // B. Tracking Mouse coordinates
  window.addEventListener('mousemove', (e) => {
    state.normMouseX = (e.clientX / window.innerWidth) - 0.5;
    state.normMouseY = (e.clientY / window.innerHeight) - 0.5;

    // Route coordinates to top-left HUD readout
    if (valLat && valLon) {
      valLat.textContent = (state.normMouseY * -45).toFixed(3);
      valLon.textContent = (state.normMouseX * 90).toFixed(3);
    }
  });

  document.addEventListener('mouseleave', () => {
    state.normMouseX = 0;
    state.normMouseY = 0;
  });

  if (btnResetRot) {
    btnResetRot.addEventListener('click', () => {
      state.normMouseX = 0;
      state.normMouseY = 0;
      state.currentMouseX = 0;
      state.currentMouseY = 0;
    });
  }

  // C. Card clicks and Focus State Machine
  cards.forEach((card, idx) => {
    const cardState = cardStates[idx];
    const closeBtn = card.querySelector('.close-btn');

    // Hover listeners
    card.addEventListener('mouseenter', () => {
      if (state.focusedCard) return;
      cardState.isHovered = true;

      // Trigger laser pulse bead animation on the corresponding beam line
      const beam = document.getElementById(`beam-${idx}`);
      if (beam) {
        beam.classList.remove('pulse-trigger');
        void beam.offsetWidth; // trigger reflow
        beam.classList.add('pulse-trigger');
      }
    });

    card.addEventListener('mouseleave', () => {
      cardState.isHovered = false;
      cardState.targetTiltX = 0;
      cardState.targetTiltY = 0;
    });

    // Glare tracking
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      card.style.setProperty('--card-glare-x', `${(x / rect.width * 100).toFixed(1)}%`);
      card.style.setProperty('--card-glare-y', `${(y / rect.height * 100).toFixed(1)}%`);

      if (state.focusedCard === card) return;

      // Calculate tilt yaw/pitch bounds [-18 to +18deg]
      cardState.targetTiltX = -((y / rect.height) - 0.5) * 36;
      cardState.targetTiltY = ((x / rect.width) - 0.5) * 36;
    });

    // Node select breakout trigger
    card.addEventListener('click', (e) => {
      if (e.target.closest('.close-btn')) return;
      if (state.focusedCard) return; // ignore if another card is focused

      state.focusedCard = card;
      state.orbitSpeed = 0;
      state.targetChamberZ = -200; // pull chamber back to emphasize focused card
      orbitContainer.classList.add('has-focused-card');
      card.classList.add('focused');
      
      // Calculate angular rot offset to rotate focused card to the front center
      const speedMultipliers = [1.05, 0.8, 1.25, 0.95, 1.15, 0.7];
      const currentOrbitAngle = (state.orbitRotationY * speedMultipliers[idx]) % 360;
      const cardOrbitAngle = (cardState.baseAngle + currentOrbitAngle) % 360;
      
      // Find shortest rotation distance
      let diff = 180 - cardOrbitAngle;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;

      // Translate delta Y back using card's specific multiplier
      const diffOrbitRotY = diff / speedMultipliers[idx];
      state.targetOrbitRotationY = state.orbitRotationY + diffOrbitRotY;
    });

    // Node return trigger
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (state.focusedCard !== card) return;

        state.focusedCard.classList.remove('focused');
        state.focusedCard = null;
        state.targetChamberZ = 0;
        orbitContainer.classList.remove('has-focused-card');

        // Resume slow automatic orbits
        setTimeout(() => {
          if (!state.focusedCard) {
            state.orbitSpeed = config.orbitSpeedBase;
          }
        }, 800);
      });
    }
  });

  // Linear Interpolation helper
  function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }

  // D. Real-Time Chamber and Orbit physics Tick Loop
  function tick() {
    state.time += 0.01;

    // 1. Telemetry drift simulation
    state.tempCurrent = lerp(state.tempCurrent, state.tempBase + Math.sin(state.time * 2) * 2.5, 0.03);
    if (tempEl) {
      tempEl.textContent = state.tempCurrent.toFixed(1);
    }

    // 2. Chamber rotation tracking (lerp offsets to create momentum lag)
    state.currentMouseX += (state.normMouseX - state.currentMouseX) * config.dampFactor;
    state.currentMouseY += (state.normMouseY - state.currentMouseY) * config.dampFactor;
    state.currentChamberZ += (state.targetChamberZ - state.currentChamberZ) * 0.08;

    // Soft camera bobbing float offsets
    const cameraRotX = Math.sin(state.time * 0.5) * 2.2;
    const cameraRotY = Math.cos(state.time * 0.4) * 2.5;

    const chamberRotX = state.currentMouseY * -20 + cameraRotX; // pitch
    const chamberRotY = state.currentMouseX * 20 + cameraRotY;  // yaw

    room.style.setProperty('--room-rot-x', `${chamberRotX.toFixed(2)}deg`);
    room.style.setProperty('--room-rot-y', `${chamberRotY.toFixed(2)}deg`);
    room.style.setProperty('--room-z', `${state.currentChamberZ.toFixed(2)}px`);

    // Holographic core floating & continuous rotation bobs
    if (core && !orbitContainer.classList.contains('has-focused-card')) {
      const coreFloatY = Math.sin(state.time * 1.5) * 12;
      const coreRotY = state.time * 40;
      const coreRotX = Math.cos(state.time * 0.8) * 10;
      core.style.transform = `translate3d(0px, ${coreFloatY.toFixed(2)}px, 0px) rotateY(${coreRotY.toFixed(2)}deg) rotateX(${coreRotX.toFixed(2)}deg)`;
    }

    // 3. Orbit angle computations
    if (!state.focusedCard) {
      state.targetOrbitRotationY -= state.orbitSpeed;
    }
    state.orbitRotationY += (state.targetOrbitRotationY - state.orbitRotationY) * 0.085;

    // Independent Card speed multipliers
    const speedMultipliers = [1.05, 0.8, 1.25, 0.95, 1.15, 0.7];

    // 4. Update individual card placements
    cards.forEach((card, idx) => {
      const cardState = cardStates[idx];
      const isFocused = (state.focusedCard === card);

      // Lerp float states [0 to 1]
      cardState.hoverValue += (((cardState.isHovered && !state.focusedCard) ? 1 : 0) - cardState.hoverValue) * 0.15;
      cardState.focusValue += ((isFocused ? 1 : 0) - cardState.focusValue) * 0.085;

      // Lerp custom hover tilt coordinates
      cardState.currentTiltX += (cardState.targetTiltX - cardState.currentTiltX) * 0.15;
      cardState.currentTiltY += (cardState.targetTiltY - cardState.currentTiltY) * 0.15;

      // Orbital angle math
      const cardAngle = (state.orbitRotationY * speedMultipliers[idx]) + cardState.baseAngle;
      const rad = cardAngle * Math.PI / 180;

      // Normal base coordinates on circular ring
      const orbitX = Math.sin(rad) * config.radiusX;
      const orbitZ = Math.cos(rad) * config.radiusZ;
      // Individual float bobs (sine wave offset)
      const orbitY = Math.sin(state.time * 2 + idx * 1.3) * 16;

      // Base scaling and depth indicators
      const scaleBase = 0.85 + ((Math.cos(rad) + 1.0) / 2.0) * 0.22; // ranges 0.85 to 1.07
      const opacityBase = 0.35 + ((Math.cos(rad) + 1.0) / 2.0) * 0.65; // ranges 0.35 to 1.0

      // Depth of Field (DoF) calculations (back cards get lens blurred)
      let lensBlur = 0;
      if (orbitZ < -100) {
        // Blur scales up to 4.5px depending on depth distance past -100px Z
        lensBlur = Math.min(4.5, Math.abs(orbitZ + 100) / 50);
      }

      // Interpolate normal positions toward Focused breakout origin
      const x = lerp(orbitX, 0, cardState.focusValue);
      const y = lerp(orbitY, 0, cardState.focusValue);
      // Adding Z offset on hover pulls card forward slightly
      const z = lerp(orbitZ + cardState.hoverValue * 50, 420, cardState.focusValue);
      
      const scale = lerp(scaleBase + cardState.hoverValue * 0.06, 1.35, cardState.focusValue);
      const opacity = lerp(opacityBase, 1.0, cardState.focusValue);
      
      // Clear lens blur on focus
      const blurVal = lerp(lensBlur, 0, cardState.focusValue);

      // Rotational matrix tilt matching cursor coordinates and hover values
      const cardRotX = lerp(cardState.currentTiltX, 0, cardState.focusValue);
      const cardRotY = lerp(cardState.currentTiltY, 0, cardState.focusValue);

      // Z-Index layer sorting driven by relative depth
      const zIndex = Math.round(lerp((Math.cos(rad) + 1.0) * 100, 500, cardState.focusValue));

      // Apply coordinates through 3D transform matrices
      card.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) scale(${scale.toFixed(3)}) rotateX(${cardRotX.toFixed(2)}deg) rotateY(${cardRotY.toFixed(2)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = zIndex;
      card.style.filter = blurVal > 0.1 ? `blur(${blurVal.toFixed(2)}px)` : '';

      // Update corresponding 3D vector laser beam connection coordinates
      const beam = beams[idx];
      if (beam) {
        // Calculate 3D distance and vector angles from room center (0,0,0) to card (x,y,z)
        const dist = Math.sqrt(x * x + y * y + z * z);
        const yaw = Math.atan2(x, z) * 180 / Math.PI;
        const pitch = Math.asin(y / dist) * 180 / Math.PI;
        
        beam.style.width = `${dist.toFixed(1)}px`;
        beam.style.transform = `rotateY(${yaw.toFixed(2)}deg) rotateX(${-pitch.toFixed(2)}deg)`;
      }
    });

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}
