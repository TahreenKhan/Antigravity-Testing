/* ==========================================================================
   Interactive 3D Tilted Elliptical Carousel - Redesigned script
   ========================================================================== */

function runInit() {
  initParticles();
  initCarousel();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', runInit);
} else {
  runInit();
}

/* ==========================================================================
   1. Interactive Particles System (Canvas)
   ========================================================================== */
function initParticles() {
  const canvas = document.getElementById('bg-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particlesArray = [];
  let mouse = { x: null, y: null, radius: 170 };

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
      this.size = Math.random() * 2.2 + 0.6;
      this.speedX = Math.random() * 0.4 - 0.2;
      this.speedY = -(Math.random() * 0.55 + 0.15); // float upwards
      
      const themeRand = Math.random();
      if (themeRand < 0.35) {
        this.color = '0, 242, 254'; // Cyan
      } else if (themeRand < 0.7) {
        this.color = '139, 92, 246'; // Purple
      } else {
        this.color = '248, 250, 252'; // Soft slate white
      }
      
      this.alpha = 0;
      this.targetAlpha = Math.random() * 0.28 + 0.08;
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

      // Mouse repulsion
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
   2. 3D Tilted Elliptical Orbit Carousel Logic
   ========================================================================== */
function initCarousel() {
  const stage = document.getElementById('carousel-stage');
  const track = document.getElementById('carousel-track');
  const cards = document.querySelectorAll('.carousel-card');
  
  if (!stage || !track || cards.length === 0) return;

  // Redesigned Elliptical Parameters
  // 25-degree tilted ring parameters
  const R = 380; // orbit radius
  const tiltAngle = 25;
  const tiltRad = tiltAngle * Math.PI / 180;

  const config = {
    angleIncrement: 45, // 360 / 8 cards
    dragSensitivity: 0.15, // drag mouse tracking multiplier
    friction: 0.94, // decelerate physics
    autoRotateBaseSpeed: 0.035, // auto degrees shift per frame
    Rx: R,
    Rz: R * Math.cos(tiltRad),
    Ry: R * Math.sin(tiltRad)
  };

  // State Tracker
  const state = {
    rotationY: 0, // track current Y angle in degrees
    targetRotationY: 0, // track target Y angle in degrees
    isDragging: false,
    startX: 0,
    startRotationY: 0,
    velocity: 0,
    lastX: 0,
    autoRotateSpeed: config.autoRotateBaseSpeed,
    expandedCard: null,
    isAnimatingToCenter: false,
    
    // Normalize mouse coords for global parallax
    normMouseX: 0,
    normMouseY: 0
  };

  // Track hover, tilt, and expansion states separately for each card
  const cardStates = Array.from(cards).map(() => ({
    hoverValue: 0, // lerped 0 to 1 on hover
    expandValue: 0, // lerped 0 to 1 on expand
    tiltX: 0, // current rotational X-tilt
    tiltY: 0, // current rotational Y-tilt
    targetTiltX: 0,
    targetTiltY: 0,
    isHovered: false
  }));

  // Track mouse coordinates for parallax
  window.addEventListener('mousemove', (e) => {
    state.normMouseX = (e.clientX / window.innerWidth) - 0.5;
    state.normMouseY = (e.clientY / window.innerHeight) - 0.5;
  });

  document.addEventListener('mouseleave', () => {
    state.normMouseX = 0;
    state.normMouseY = 0;
  });

  // Bind individual card listeners
  cards.forEach((card, idx) => {
    // A. Hover Listeners
    card.addEventListener('mouseenter', () => {
      if (state.expandedCard) return;
      cardStates[idx].isHovered = true;
    });

    card.addEventListener('mouseleave', () => {
      cardStates[idx].isHovered = false;
      cardStates[idx].targetTiltX = 0;
      cardStates[idx].targetTiltY = 0;
    });

    card.addEventListener('mousemove', (e) => {
      if (state.expandedCard === card) return; // ignore tilt when expanded
      
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      
      // Calculate local mouse tilt targets (-12 to +12 degrees)
      if (cardStates[idx].isHovered) {
        cardStates[idx].targetTiltX = -((y / rect.height) - 0.5) * 24;
        cardStates[idx].targetTiltY = ((x / rect.width) - 0.5) * 24;
      }

      // Live reflection glare variables
      card.style.setProperty('--card-glare-x', `${(x / rect.width) * 100}%`);
      card.style.setProperty('--card-glare-y', `${(y / rect.height) * 100}%`);
    });

    // B. Card Click Interaction
    card.addEventListener('click', (e) => {
      // Ignore click if close button is targeted
      if (e.target.classList.contains('close-btn')) return;

      if (state.expandedCard && state.expandedCard !== card) {
        closeExpandedCard();
      }

      if (state.expandedCard === card) return; // already centered

      // Calculate shortest path rotation to bring card to front (angle = 0)
      const baseAngle = idx * config.angleIncrement;
      const targetAngle = -baseAngle;
      
      const diff = ((targetAngle - state.rotationY) % 360);
      let shortestDiff = diff;
      
      if (diff > 180) shortestDiff -= 360;
      if (diff < -180) shortestDiff += 360;

      state.targetRotationY = state.rotationY + shortestDiff;
      state.autoRotateSpeed = 0;
      state.isAnimatingToCenter = true;

      // Expand card details
      expandCard(card);
    });

    // C. Close Button Listeners
    const closeBtn = card.querySelector('.close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        closeExpandedCard();
      });
    }
  });

  // 3. Dragging & Inertia Physics
  function handleDragStart(clientX) {
    if (state.expandedCard) return;
    
    state.isDragging = true;
    state.startX = clientX;
    state.startRotationY = state.targetRotationY;
    state.lastX = clientX;
    state.velocity = 0;
    state.autoRotateSpeed = 0;
    state.isAnimatingToCenter = false;
  }

  function handleDragMove(clientX) {
    if (!state.isDragging) return;

    const dx = clientX - state.startX;
    const angleChange = dx * config.dragSensitivity;
    state.targetRotationY = state.startRotationY + angleChange;

    state.velocity = clientX - state.lastX;
    state.lastX = clientX;
  }

  function handleDragEnd() {
    if (!state.isDragging) return;
    state.isDragging = false;

    // Apply inertia velocity
    const momentum = state.velocity * config.dragSensitivity * 7.5;
    state.targetRotationY += momentum;

    // Snap to closest 45deg coordinate
    const nearestIndex = Math.round(-state.targetRotationY / config.angleIncrement);
    state.targetRotationY = -nearestIndex * config.angleIncrement;
    
    // Resume auto-rotation
    setTimeout(() => {
      if (!state.isDragging && !state.expandedCard && !state.isAnimatingToCenter) {
        state.autoRotateSpeed = config.autoRotateBaseSpeed;
      }
    }, 2000);
  }

  // Bind Stage drag events
  stage.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || e.target.closest('.close-btn') || e.target.closest('.card-detail')) return;
    handleDragStart(e.clientX);
  });

  window.addEventListener('mousemove', (e) => {
    handleDragMove(e.clientX);
  });

  window.addEventListener('mouseup', () => {
    handleDragEnd();
  });

  // Touch triggers
  stage.addEventListener('touchstart', (e) => {
    if (e.touches.length > 0 && !e.target.closest('.card-detail')) {
      handleDragStart(e.touches[0].clientX);
    }
  }, { passive: true });

  stage.addEventListener('touchmove', (e) => {
    if (e.touches.length > 0) {
      handleDragMove(e.touches[0].clientX);
    }
  }, { passive: true });

  stage.addEventListener('touchend', () => {
    handleDragEnd();
  });

  // Keyboard navigation
  window.addEventListener('keydown', (e) => {
    if (state.expandedCard) return;
    
    if (e.key === 'ArrowLeft') {
      state.autoRotateSpeed = 0;
      state.targetRotationY += config.angleIncrement;
      state.targetRotationY = Math.round(state.targetRotationY / config.angleIncrement) * config.angleIncrement;
    } else if (e.key === 'ArrowRight') {
      state.autoRotateSpeed = 0;
      state.targetRotationY -= config.angleIncrement;
      state.targetRotationY = Math.round(state.targetRotationY / config.angleIncrement) * config.angleIncrement;
    }
  });

  // 4. Card Expansion Controls
  function expandCard(card) {
    state.expandedCard = card;
    track.classList.add('has-expanded');
    card.classList.add('expanded');
    
    const idx = parseInt(card.getAttribute('data-index'), 10);
    state.targetRotationY = -idx * config.angleIncrement;

    // Reset details scrollbar to top immediately on activation
    const detail = card.querySelector('.card-detail');
    if (detail) {
      detail.scrollTop = 0;
    }
  }

  function closeExpandedCard() {
    if (!state.expandedCard) return;
    
    state.expandedCard.classList.remove('expanded');
    state.expandedCard = null;
    track.classList.remove('has-expanded');
    
    setTimeout(() => {
      if (!state.isDragging && !state.expandedCard) {
        state.autoRotateSpeed = config.autoRotateBaseSpeed;
        state.isAnimatingToCenter = false;
      }
    }, 1500);
  }

  // Utility helper for lerping
  function lerp(start, end, amt) {
    return (1 - amt) * start + amt * end;
  }

  // 5. Physics Tick Loop (Interpolates positions, scale, tilt, and depth parallax)
  function updatePhysics() {
    // Dynamic Y rotation
    if (!state.isDragging && !state.expandedCard && state.autoRotateSpeed !== 0) {
      state.targetRotationY -= state.autoRotateSpeed;
    }

    const lerpFactor = state.isDragging ? 0.18 : 0.085;
    state.rotationY += (state.targetRotationY - state.rotationY) * lerpFactor;

    // Loop through cards to calculate 3D elliptical values dynamically
    cards.forEach((card, idx) => {
      const cardState = cardStates[idx];
      const baseAngle = idx * config.angleIncrement;
      const cardAngle = state.rotationY + baseAngle;
      const rad = cardAngle * Math.PI / 180;

      // Base Elliptical Coordinates
      const orbitX = Math.sin(rad) * config.Rx;
      const orbitZ = Math.cos(rad) * config.Rz;
      // Negative Ry lifts front center up, shifts back center down
      const orbitY = -Math.cos(rad) * config.Ry;

      // Base scaling and depth shading (opacity) driven by cos(rad)
      const orbitScale = 0.82 + (Math.cos(rad) + 1.0) / 2.0 * 0.33; // range 0.82 to 1.15
      const orbitOpacity = 0.25 + (Math.cos(rad) + 1.0) / 2.0 * 0.75; // range 0.25 to 1.0

      // Smoothly interpolate hover value (0 to 1)
      cardState.hoverValue += ((cardState.isHovered ? 1 : 0) - cardState.hoverValue) * 0.15;

      // Smoothly interpolate card expansion value (0 to 1)
      const isExpanded = (state.expandedCard === card);
      cardState.expandValue += ((isExpanded ? 1 : 0) - cardState.expandValue) * 0.085;

      // Smoothly interpolate tilt values
      cardState.tiltX += (cardState.targetTiltX - cardState.tiltX) * 0.15;
      cardState.tiltY += (cardState.targetTiltY - cardState.tiltY) * 0.15;

      // Calculate interactive depth-based parallax (shifts closer elements further)
      const depthMultiplier = (orbitZ + config.Rz) / (config.Rz * 2); // 0 to 1 based on depth
      const parallaxX = state.normMouseX * 65 * depthMultiplier;
      const parallaxY = state.normMouseY * 40 * depthMultiplier;

      // Blend between normal orbit position and expanded position
      const x = lerp(orbitX + parallaxX, 0, cardState.expandValue);
      // Elevated center card: shifts Y up to -35px to break out of horizontal orbit height
      const y = lerp(orbitY + parallaxY, -35, cardState.expandValue);
      // Detaches Z coordinates from normal orbit center (pulls forward to 450px)
      const z = lerp(orbitZ + cardState.hoverValue * 65, 450, cardState.expandValue);

      // Blend scale and opacity (expand centers to 1.35x breakout size)
      const scale = lerp(orbitScale + cardState.hoverValue * 0.07, 1.35, cardState.expandValue);
      const opacity = lerp(orbitOpacity, 1.0, cardState.expandValue);

      // Dynamically override z-index to overlay overlapping elements correctly
      const zIndex = Math.round(lerp((Math.cos(rad) + 1.0) * 100, 500, cardState.expandValue));

      // Apply complete 3D transform to card
      card.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, ${z.toFixed(2)}px) scale(${scale.toFixed(3)}) rotateX(${cardState.tiltX.toFixed(2)}deg) rotateY(${cardState.tiltY.toFixed(2)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.zIndex = zIndex;
    });

    requestAnimationFrame(updatePhysics);
  }
  requestAnimationFrame(updatePhysics);
}
