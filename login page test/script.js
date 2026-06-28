/* ==========================================================================
   Premium Futuristic Login System - Script
   ========================================================================== */

function runInit() {
  initParticles();
  initCardInteractions();
  initFormInteractions();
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
  const canvas = document.getElementById('particle-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let particlesArray = [];
  let mouse = { x: null, y: null, radius: 150 };

  // Set canvas size
  function setCanvasSize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  setCanvasSize();
  window.addEventListener('resize', setCanvasSize);

  // Track mouse coordinates for particle interaction
  window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  window.addEventListener('mouseout', () => {
    mouse.x = null;
    mouse.y = null;
  });

  // Particle Representation
  class Particle {
    constructor() {
      this.reset();
      // Distribute particles across the canvas initially
      this.y = Math.random() * canvas.height;
    }

    reset() {
      this.x = Math.random() * canvas.width;
      this.y = canvas.height + Math.random() * 100; // start below screen
      this.size = Math.random() * 2.5 + 0.5;
      this.speedX = Math.random() * 0.6 - 0.3; // gentle drift left/right
      this.speedY = -(Math.random() * 0.8 + 0.2); // upward flow
      
      // Select cyan, purple, or soft white color themes
      const colorRand = Math.random();
      if (colorRand < 0.35) {
        this.color = '6, 182, 212'; // Cyan
      } else if (colorRand < 0.7) {
        this.color = '139, 92, 246'; // Violet/Purple
      } else {
        this.color = '248, 250, 252'; // Slate/White
      }
      
      this.alpha = 0;
      this.targetAlpha = Math.random() * 0.35 + 0.15;
      this.fadeSpeed = Math.random() * 0.01 + 0.005;
    }

    update() {
      this.x += this.speedX;
      this.y += this.speedY;

      // Handle alpha fading in on birth, fading out near top
      if (this.alpha < this.targetAlpha && this.y > 100) {
        this.alpha += this.fadeSpeed;
      }
      
      // Fade out as it approaches the top of the viewport
      if (this.y < 150) {
        this.alpha -= 0.01;
      }

      // Check boundaries
      if (this.y < 0 || this.alpha <= 0 || this.x < 0 || this.x > canvas.width) {
        this.reset();
      }

      // Mouse repulsion physics
      if (mouse.x !== null && mouse.y !== null) {
        const dx = this.x - mouse.x;
        const dy = this.y - mouse.y;
        const distance = Math.hypot(dx, dy);
        
        if (distance < mouse.radius) {
          const force = (mouse.radius - distance) / mouse.radius; // 0 to 1 force
          const forceDirectionX = dx / distance;
          const forceDirectionY = dy / distance;
          
          // Apply pushing force
          this.x += forceDirectionX * force * 1.5;
          this.y += forceDirectionY * force * 1.5;
          
          // Brighten up slightly when cursor is near
          if (this.alpha < this.targetAlpha + 0.2) {
            this.alpha += 0.02;
          }
        }
      }
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${this.color}, ${Math.max(0, Math.min(this.alpha, 1))})`;
      
      // Add a subtle glowing effect to large cyan/purple particles
      if (this.size > 2 && (this.color.startsWith('6') || this.color.startsWith('139'))) {
        ctx.shadowBlur = 8;
        ctx.shadowColor = `rgba(${this.color}, ${this.alpha})`;
      } else {
        ctx.shadowBlur = 0;
      }
      
      ctx.fill();
    }
  }

  // Populate Particle Pool
  const particleCount = Math.min(80, Math.floor((canvas.width * canvas.height) / 18000));
  for (let i = 0; i < particleCount; i++) {
    particlesArray.push(new Particle());
  }

  // Animation Loop
  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Reset shadow properties for general drawings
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
   2. 3D Card Tilt, Glare, & Magnetic Button Interactions
   ========================================================================== */
function initCardInteractions() {
  const card = document.getElementById('login-card');
  const glare = document.getElementById('card-glare');
  if (!card) return;

  // Track position references
  let rect = card.getBoundingClientRect();
  window.addEventListener('resize', () => {
    rect = card.getBoundingClientRect();
  });

  // Target states vs Current states (for smooth lerping interpolation)
  const state = {
    mouse: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    card: {
      rotateX: 0,
      rotateY: 0,
      currentRotateX: 0,
      currentRotateY: 0,
      maxTilt: 8 // Degree threshold for clean premium tilting
    },
    glare: {
      x: 50,
      y: 50,
      currentX: 50,
      currentY: 50
    }
  };

  // Find all magnetic elements in scope
  const magneticElements = document.querySelectorAll('.magnetic');
  const magnetics = Array.from(magneticElements).map(el => {
    return {
      element: el,
      x: 0,
      y: 0,
      currentX: 0,
      currentY: 0,
      rect: el.getBoundingClientRect(),
      threshold: 80, // Activation radius from button center
      strength: 0.3  // Gravity multiplier
    };
  });

  // Re-fetch button bounding boxes on resize
  window.addEventListener('resize', () => {
    magnetics.forEach(m => {
      m.rect = m.element.getBoundingClientRect();
    });
  });

  // Track mouse movements
  window.addEventListener('mousemove', (e) => {
    state.mouse.x = e.clientX;
    state.mouse.y = e.clientY;
    
    // 1. Calculate Tilt Targets
    const cardCenterX = rect.left + rect.width / 2;
    const cardCenterY = rect.top + rect.height / 2;
    
    // Relative displacement from center
    const dx = e.clientX - cardCenterX;
    const dy = e.clientY - cardCenterY;
    
    // Normalize based on screen dimensions
    state.card.rotateY = (dx / (window.innerWidth / 2)) * state.card.maxTilt;
    state.card.rotateX = -(dy / (window.innerHeight / 2)) * state.card.maxTilt;

    // 2. Glare Coordinates (relative percentage on card overlay)
    const glareX = ((e.clientX - rect.left) / rect.width) * 100;
    const glareY = ((e.clientY - rect.top) / rect.height) * 100;
    state.glare.x = glareX;
    state.glare.y = glareY;

    // 3. Magnetic Button Targets
    magnetics.forEach(m => {
      const btnCenterX = m.rect.left + m.rect.width / 2;
      const btnCenterY = m.rect.top + m.rect.height / 2;
      const mDx = e.clientX - btnCenterX;
      const mDy = e.clientY - btnCenterY;
      const dist = Math.hypot(mDx, mDy);

      if (dist < m.threshold) {
        // Attract element towards cursor coordinates
        m.x = mDx * m.strength;
        m.y = mDy * m.strength;
      } else {
        // Release back to base coordinates
        m.x = 0;
        m.y = 0;
      }
    });
  });

  // Reset to default on mouse leaving viewport
  document.addEventListener('mouseleave', () => {
    state.card.rotateX = 0;
    state.card.rotateY = 0;
    state.glare.x = 50;
    state.glare.y = 50;
    magnetics.forEach(m => {
      m.x = 0;
      m.y = 0;
    });
  });

  // Render/Update Loop (Lerp Calculations for Smooth Motion)
  function render() {
    // Lerping Factor (0.08 is soft, 0.15 is snappy)
    const lerpFactor = 0.08;

    // A. Interpolate Card Tilt rotations
    state.card.currentRotateX += (state.card.rotateX - state.card.currentRotateX) * lerpFactor;
    state.card.currentRotateY += (state.card.rotateY - state.card.currentRotateY) * lerpFactor;

    // B. Interpolate Glare coordinates
    state.glare.currentX += (state.glare.x - state.glare.currentX) * lerpFactor;
    state.glare.currentY += (state.glare.y - state.glare.currentY) * lerpFactor;

    // Apply Card Styles
    card.style.transform = `rotateX(${state.card.currentRotateX.toFixed(3)}deg) rotateY(${state.card.currentRotateY.toFixed(3)}deg)`;
    card.style.setProperty('--glare-x', `${state.glare.currentX.toFixed(2)}%`);
    card.style.setProperty('--glare-y', `${state.glare.currentY.toFixed(2)}%`);

    // C. Interpolate & Apply Magnetic Button translations
    magnetics.forEach(m => {
      m.currentX += (m.x - m.currentX) * 0.12;
      m.currentY += (m.y - m.currentY) * 0.12;
      
      m.element.style.transform = `translate3d(${m.currentX.toFixed(2)}px, ${m.currentY.toFixed(2)}px, 0)`;
    });

    requestAnimationFrame(render);
  }
  requestAnimationFrame(render);
}

/* ==========================================================================
   3. Form Inputs & Control Toggles
   ========================================================================== */
function initFormInteractions() {
  const form = document.getElementById('login-form');
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.getElementById('password-toggle');
  
  if (!form || !passwordInput || !passwordToggle) return;

  const eyeShow = passwordToggle.querySelector('.eye-show');
  const eyeHide = passwordToggle.querySelector('.eye-hide');

  // Password Visibility Toggle
  passwordToggle.addEventListener('click', () => {
    const isPassword = passwordInput.getAttribute('type') === 'password';
    passwordInput.setAttribute('type', isPassword ? 'text' : 'password');
    
    if (isPassword) {
      eyeShow.classList.add('hidden');
      eyeHide.classList.remove('hidden');
    } else {
      eyeShow.classList.remove('hidden');
      eyeHide.classList.add('hidden');
    }
  });

  // Simulated Submission (Adds premium feedback loop)
  const submitBtn = document.getElementById('btn-submit');
  const emailInput = document.getElementById('email');

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Verify fields are valid
    if (!emailInput.value || !passwordInput.value) return;

    // Toggle loading UI feedback
    const btnText = submitBtn.querySelector('.btn-text');
    const btnArrow = submitBtn.querySelector('.btn-arrow');
    const originalText = btnText.innerText;

    submitBtn.style.pointerEvents = 'none';
    submitBtn.style.opacity = '0.85';
    btnText.innerText = 'Connecting...';
    btnArrow.classList.add('hidden');

    // Simulate cybernetic verification loop
    setTimeout(() => {
      btnText.innerText = 'Access Granted';
      submitBtn.style.background = 'linear-gradient(135deg, #10B981, #059669)';
      submitBtn.style.boxShadow = '0 0 25px rgba(16, 185, 129, 0.4)';
      
      // Redirect or reset after success simulation
      setTimeout(() => {
        btnText.innerText = originalText;
        submitBtn.style.background = '';
        submitBtn.style.boxShadow = '';
        submitBtn.style.pointerEvents = 'all';
        submitBtn.style.opacity = '1';
        btnArrow.classList.remove('hidden');
        form.reset();
      }, 1500);

    }, 2000);
  });
}
