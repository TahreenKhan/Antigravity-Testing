/* ==========================================================================
   Cinematic Product Scroll Storytelling - Script
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initScrollStory();
});

/* ==========================================================================
   1. Interactive Particles System (Canvas)
   ========================================================================== */
function initParticles() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particlesArray = [];
  let mouse = { x: null, y: null, radius: 150 };

  function setCanvasSize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  setCanvasSize();
  window.addEventListener('resize', setCanvasSize);

  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
  });

  class Particle {
    constructor() {
      this.reset();
      this.y = Math.random() * canvas.height;
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height + Math.random() * 80;
      this.size = Math.random() * 2.2 + 0.5;
      this.speedX = Math.random() * 0.4 - 0.2;
      this.speedY = -(Math.random() * 0.6 + 0.1);
      
      const themeRand = Math.random();
      if (themeRand < 0.35) {
        this.color = '0, 242, 254'; // Cyan
      } else if (themeRand < 0.7) {
        this.color = '139, 92, 246'; // Purple
      } else {
        this.color = '248, 250, 252'; // White
      }
      
      this.alpha = 0;
      this.targetAlpha = Math.random() * 0.25 + 0.08;
      this.fadeSpeed = Math.random() * 0.007 + 0.003;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      if (this.alpha < this.targetAlpha && this.y > 100) {
        this.alpha += this.fadeSpeed;
      }
      
      if (this.y < 120) {
        this.alpha -= 0.008;
      }

      if (this.y < 0 || this.alpha <= 0 || this.x < 0 || this.x > canvas.width) {
        this.reset();
      }

      // Repelled by cursor
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const distance = Math.hypot(dx, dy);

        if (distance < mouse.radius) {
          const force = (mouse.radius - distance) / mouse.radius;
          const dirX = dx / distance;
          const dirY = dy / distance;
          
          this.x += dirX * force * 1.5;
          this.y += dirY * force * 1.5;
          
          if (this.alpha < this.targetAlpha + 0.1) {
            this.alpha += 0.01;
          }
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${Math.max(0, Math.min(this.alpha, 1))})`;
      
      if (this.size > 1.8 && (this.color.startsWith('139') || this.color.startsWith('0'))) {
        ctx.shadowBlur = 6;
        ctx.shadowColor = `rgba(${this.color}, ${this.alpha})`;
      } else {
        ctx.shadowBlur = 0;
      }
      
      ctx.fill();
    }
  }

  const particleCount = Math.min(60, Math.floor((canvas.width * canvas.height) / 22000));
  for (let i = 0; i < particleCount; i++) {
    particlesArray.push(new Particle());
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.shadowBlur = 0;

    for (let i = 0; i < particlesArray.length; i++) {
      particlesArray[i].update();
      particlesArray[i].draw();
    }
    requestAnimationFrame(animate);
  }
  animate();
}

/* ==========================================================================
   2. Scroll Storytelling Engine
   ========================================================================== */
function initScrollStory() {
  const model = document.getElementById('product-model');
  const hudVectors = document.getElementById('hud-vectors');
  const specLeft = document.getElementById('card-spec-left');
  const specRight = document.getElementById('card-spec-right');
  const featureCards = document.querySelectorAll('.feature-card');
  const initBtn = document.getElementById('btn-initialize');
  const featuresColumn = document.querySelector('.features-column');
  const ctaCard = document.querySelector('.cta-glass-card');

  if (!model) return;

  // State tracker
  const state = {
    scrollProgress: 0,
    currentProgress: 0, // lerped current scroll progress
    
    // Mouse coords for subtle parallax
    normMouseX: 0,
    normMouseY: 0,
    currentMouseX: 0,
    currentMouseY: 0,

    // Time factor for constant slow rotate bobs
    time: 0
  };

  // 1. Mouse Events for Parallax & Spotlight coordinates
  window.addEventListener('mousemove', (e) => {
    state.normMouseX = (e.clientX / window.innerWidth) - 0.5;
    state.normMouseY = (e.clientY / window.innerHeight) - 0.5;
  });

  document.addEventListener('mouseleave', () => {
    state.normMouseX = 0;
    state.normMouseY = 0;
  });

  // Track scrolling positions
  window.addEventListener('scroll', () => {
    const scrollY = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    state.scrollProgress = maxScroll > 0 ? scrollY / maxScroll : 0;
  });

  // 2. Feature Cards Hover Highlights (Section 2)
  featureCards.forEach(card => {
    const target = card.getAttribute('data-target');

    card.addEventListener('mouseenter', () => {
      // Apply active outline highlighting class to target model elements
      document.body.className = `isolate-${target}`;
      card.classList.add('isolated-active');
    });

    card.addEventListener('mouseleave', () => {
      document.body.className = '';
      card.classList.remove('isolated-active');
    });

    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      card.style.setProperty('--card-mx', `${mx}px`);
      card.style.setProperty('--card-my', `${my}px`);
    });
  });

  // 3. Simulated Sync Integration Button (Section 5)
  if (initBtn) {
    initBtn.addEventListener('click', () => {
      const btnText = initBtn.querySelector('.btn-text');
      const btnArrow = initBtn.querySelector('.btn-arrow');
      const statusPill = document.querySelector('.cta-status');
      
      initBtn.style.pointerEvents = 'none';
      initBtn.style.opacity = '0.85';
      btnText.textContent = 'Synchronizing Array...';
      btnArrow.style.display = 'none';

      setTimeout(() => {
        btnText.textContent = 'Array Synchronized';
        initBtn.style.background = 'linear-gradient(135deg, #10B981, #059669)';
        initBtn.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.4)';
        if (statusPill) {
          statusPill.textContent = 'SYSTEM INTEGRATED';
          statusPill.style.color = '#10B981';
        }

        setTimeout(() => {
          btnText.textContent = 'Sync Core Module';
          initBtn.style.background = '';
          initBtn.style.boxShadow = '';
          initBtn.style.pointerEvents = 'all';
          initBtn.style.opacity = '1';
          btnArrow.style.display = '';
          if (statusPill) {
            statusPill.textContent = 'QUANTUM LINK READY';
            statusPill.style.color = '';
          }
        }, 3000);
      }, 2500);
    });
  }

  // Linear Interpolation helper
  function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }

  // 4. Smooth Animation Render/Update Tick Loop
  function updateStory() {
    state.time += 0.015;

    // Smoothly lerp mouse coordinate parallax offsets (avoid snapping lags)
    state.currentMouseX += (state.normMouseX - state.currentMouseX) * 0.08;
    state.currentMouseY += (state.normMouseY - state.currentMouseY) * 0.08;

    // Smoothly lerp scroll progress coordinate (delivers buttery scrolling inertia)
    state.currentProgress += (state.scrollProgress - state.currentProgress) * 0.08;

    const p = state.currentProgress; // shortcut ref [0 to 1]

    // Declare coordinate target variables
    let modelX = 0;
    let modelY = 0;
    let modelZ = 0;
    let rotX = 18; // standard tilt
    let rotY = state.time * 25; // default orbital slow spin (degrees)
    let rotZ = 0;
    let scale = 1;

    // Component translations (separate values on fission splits)
    let capTopY = 0;
    let capBottomY = 0;
    let ringHorizDisp = 0;
    let ringVertDisp = 0;
    let strutDisp = 0;

    // Define screen width proportional displacement offsets
    const targetXRight = window.innerWidth > 900 ? window.innerWidth * 0.28 : 0;
    const targetXLeft = window.innerWidth > 900 ? -window.innerWidth * 0.26 : 0;

    // ----------------------------------------------------------------------
    // Coordinate Mapping logic through Scroll Zones
    // ----------------------------------------------------------------------
    if (p <= 0.2) {
      // Phase 1: Hero (Shifts right, text remains on the left)
      const ratio = p / 0.2;
      modelX = lerp(0, targetXRight, ratio);
      modelY = 0;
      modelZ = 0;
      rotX = 18;
      rotY += ratio * 45; // rotate slightly as you scroll
      scale = 1;
    } 
    else if (p > 0.2 && p <= 0.45) {
      // Phase 2: Details Columns (Shift left, spin 180deg to show details)
      const ratio = (p - 0.2) / 0.25;
      
      modelX = lerp(targetXRight, targetXLeft, ratio);
      modelY = 0;
      modelZ = 0;
      rotX = 18;
      rotY += 45 + (ratio * 180); // rotates a full half turn
      scale = 1.02;
    } 
    else if (p > 0.45 && p <= 0.7) {
      // Phase 3: Spec Zooms (Center, zoom closer, trigger HUD laser guides)
      const ratio = (p - 0.45) / 0.25;
      
      modelX = lerp(targetXLeft, 0, ratio);
      modelY = 0;
      modelZ = lerp(0, 240, ratio); // zoom in forward Z
      rotX = lerp(18, 32, ratio); // tilt down more to look inside caps
      rotY += 225 + (ratio * 90);
      scale = 1.05;
    } 
    else if (p > 0.7 && p <= 0.9) {
      // Phase 4: Fission Separation (Zoom out slightly, shift right, text on left)
      const ratio = (p - 0.7) / 0.2;
      
      modelX = lerp(0, targetXRight, ratio);
      modelY = 0;
      modelZ = lerp(240, 110, ratio);
      rotX = lerp(32, 22, ratio);
      rotY += 315 + (ratio * 135);
      scale = 1;

      // Translate top and bottom capsules vertically along polar Y axes
      capTopY = lerp(0, -78, ratio);
      capBottomY = lerp(0, 78, ratio);

      // Translate orbit rings outwards along coordinates
      ringHorizDisp = lerp(0, 120, ratio);
      ringVertDisp = lerp(0, 100, ratio);

      // Slide structural magnetic struts outwards
      strutDisp = lerp(0, 48, ratio);

      // Sine wave micro-bob on the inner core singularity (floating look)
      const bob = Math.sin(state.time * 4) * 8;
      modelY += bob;
    } 
    else {
      // Phase 5: Reassemble & resting CTA (Reassemble, shift UP, CTA at bottom)
      const ratio = (p - 0.9) / 0.1;
      
      modelX = lerp(targetXRight, 0, ratio);
      modelY = lerp(0, -180, ratio); // shift UP to clear bottom CTA space
      modelZ = lerp(110, -50, ratio); // zoom back slightly
      rotX = lerp(22, 26, ratio);
      rotY += 90 + (ratio * 45);
      scale = 0.95;

      // Snap coordinates back to center
      capTopY = lerp(-78, 0, ratio);
      capBottomY = lerp(78, 0, ratio);
      ringHorizDisp = lerp(120, 0, ratio);
      ringVertDisp = lerp(100, 0, ratio);
      strutDisp = lerp(48, 0, ratio);
    }

    // ----------------------------------------------------------------------
    // Connect Mouse Parallax (Adds floating responsive motion)
    // ----------------------------------------------------------------------
    const mouseRotX = state.currentMouseY * -12; // tilt pitch
    const mouseRotY = state.currentMouseX * 12;  // tilt yaw
    
    rotX += mouseRotX;
    rotY += mouseRotY;

    // Subtle stage translation offsets matching cursor coordinate drift
    modelX += state.currentMouseX * 35;
    modelY += state.currentMouseY * 35;

    // ----------------------------------------------------------------------
    // Apply transformations & variables to CSS engine
    // ----------------------------------------------------------------------
    model.style.setProperty('--model-x', `${modelX.toFixed(2)}px`);
    model.style.setProperty('--model-y', `${modelY.toFixed(2)}px`);
    model.style.setProperty('--model-z', `${modelZ.toFixed(2)}px`);
    model.style.setProperty('--model-rot-x', `${rotX.toFixed(2)}deg`);
    model.style.setProperty('--model-rot-y', `${rotY.toFixed(2)}deg`);
    model.style.setProperty('--model-rot-z', `${rotZ.toFixed(2)}deg`);
    model.style.setProperty('--model-scale', `${scale.toFixed(3)}`);

    // Assign separation displacements
    model.style.setProperty('--cap-top-y', `${capTopY.toFixed(2)}px`);
    model.style.setProperty('--cap-bottom-y', `${capBottomY.toFixed(2)}px`);
    model.style.setProperty('--ring-horiz-disp', `${ringHorizDisp.toFixed(2)}px`);
    model.style.setProperty('--ring-vert-disp', `${ringVertDisp.toFixed(2)}px`);
    model.style.setProperty('--strut-disp', `${strutDisp.toFixed(2)}px`);

    // ----------------------------------------------------------------------
    // Interactive Dodge & Layering Adjustments (Collision Avoidance)
    // ----------------------------------------------------------------------
    // Section 2: Dodge features column when product drifts right
    if (featuresColumn) {
      if (p > 0.18 && p <= 0.47) {
        const featuresDodgeX = Math.max(0, state.currentMouseX) * 45;
        featuresColumn.style.transform = `translateX(${featuresDodgeX.toFixed(2)}px)`;
      } else {
        featuresColumn.style.transform = '';
      }
    }

    // Section 3: Draw HUD connectors and slide spec sheets under parallax dodge
    if (p > 0.47 && p <= 0.70) {
      hudVectors.classList.add('hud-vector-active');
      specLeft.classList.add('specs-visible');
      specRight.classList.add('specs-visible');
      
      const leftDodge = state.currentMouseX < 0 ? state.currentMouseX * 30 : 0;
      const rightDodge = state.currentMouseX > 0 ? state.currentMouseX * 30 : 0;
      specLeft.style.transform = `translateX(${leftDodge.toFixed(2)}px)`;
      specRight.style.transform = `translateX(${rightDodge.toFixed(2)}px)`;
    } else {
      hudVectors.classList.remove('hud-vector-active');
      specLeft.classList.remove('specs-visible');
      specRight.classList.remove('specs-visible');
      specLeft.style.transform = '';
      specRight.style.transform = '';
    }

    // Section 5: Dodge final CTA card when product shifts down
    if (ctaCard) {
      if (p > 0.88) {
        const ctaDodgeY = Math.max(0, state.currentMouseY) * 20;
        ctaCard.style.transform = `translateY(${ctaDodgeY.toFixed(2)}px)`;
      } else {
        ctaCard.style.transform = '';
      }
    }

    requestAnimationFrame(updateStory);
  }
  requestAnimationFrame(updateStory);
}
