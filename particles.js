/**
 * Interactive Particle Network Background
 * A constellation-like particle system that draws lines between close nodes.
 */

window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('particles-bg');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Configuration
    const config = {
        particleCount: Math.min(150, Math.floor((window.innerWidth * window.innerHeight) / 12000)), // Responsive count with cap
        particleRadius: 1.5,
        particleColor: 'rgba(255, 255, 255, 0.7)',
        lineColorRaw: '255, 255, 255',
        lineDistance: 120, // max distance to draw a line
        baseSpeed: 0.5,
        mouseRadius: 150 // distance for mouse interaction
    };

    let w = canvas.width = window.innerWidth;
    let h = canvas.height = window.innerHeight;

    let particles = [];
    let mouse = { x: null, y: null };

    // Handle resize
    window.addEventListener('resize', () => {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
        config.particleCount = Math.floor((w * h) / 10000);
        initParticles();
    });

    // Handle mouse
    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    window.addEventListener('mouseout', () => {
        mouse.x = null;
        mouse.y = null;
    });

    // Handle theme changes
    window.addEventListener('themeChanged', (e) => {
        const hex = e.detail.color;
        let r = 255, g = 255, b = 255;
        if (hex === '#6c5ce7') {
            // Default theme -> keep particles white for better contrast
            r = 255; g = 255; b = 255;
        } else if (hex.startsWith('#') && hex.length === 7) {
            r = parseInt(hex.slice(1, 3), 16);
            g = parseInt(hex.slice(3, 5), 16);
            b = parseInt(hex.slice(5, 7), 16);
        }
        config.particleColor = `rgba(${r}, ${g}, ${b}, 0.7)`;
        config.lineColorRaw = `${r}, ${g}, ${b}`;
    });

    class Particle {
        constructor() {
            this.x = Math.random() * w;
            this.y = Math.random() * h;
            this.vx = (Math.random() - 0.5) * config.baseSpeed;
            this.vy = (Math.random() - 0.5) * config.baseSpeed;
            this.radius = Math.random() * config.particleRadius + 0.5;
        }

        update() {
            // Move
            this.x += this.vx;
            this.y += this.vy;

            // Bounce off edges
            if (this.x < 0 || this.x > w) this.vx *= -1;
            if (this.y < 0 || this.y > h) this.vy *= -1;

            // Mouse interaction (repel slightly)
            if (mouse.x != null && mouse.y != null) {
                let dx = mouse.x - this.x;
                let dy = mouse.y - this.y;
                let distance = Math.sqrt(dx * dx + dy * dy);
                if (distance < config.mouseRadius) {
                    const forceDirectionX = dx / distance;
                    const forceDirectionY = dy / distance;
                    const force = (config.mouseRadius - distance) / config.mouseRadius;
                    const directionX = forceDirectionX * force * 2;
                    const directionY = forceDirectionY * force * 2;
                    this.x -= directionX;
                    this.y -= directionY;
                }
            }
        }

        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
            ctx.fillStyle = config.particleColor;
            ctx.fill();
        }
    }

    function initParticles() {
        particles = [];
        for (let i = 0; i < config.particleCount; i++) {
            particles.push(new Particle());
        }
    }

    function drawLines() {
        const lineDistSq = config.lineDistance * config.lineDistance;
        const mouseRadiusSq = config.mouseRadius * config.mouseRadius;

        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                let dx = particles[i].x - particles[j].x;
                let dy = particles[i].y - particles[j].y;
                let distanceSq = dx * dx + dy * dy;

                if (distanceSq < lineDistSq) {
                    let distance = Math.sqrt(distanceSq);
                    ctx.beginPath();
                    let opacity = 1 - (distance / config.lineDistance);
                    ctx.strokeStyle = `rgba(${config.lineColorRaw}, ${opacity * 0.3})`;
                    ctx.lineWidth = 1;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
            // Draw lines to mouse
            if (mouse.x != null && mouse.y != null) {
                let dx = particles[i].x - mouse.x;
                let dy = particles[i].y - mouse.y;
                let distanceSq = dx * dx + dy * dy;

                if (distanceSq < mouseRadiusSq) {
                    let distance = Math.sqrt(distanceSq);
                    ctx.beginPath();
                    let opacity = 1 - (distance / config.mouseRadius);
                    ctx.strokeStyle = `rgba(${config.lineColorRaw}, ${opacity * 0.4})`;
                    ctx.lineWidth = 1;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
            }
        }
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);

        for (let i = 0; i < particles.length; i++) {
            particles[i].update();
            particles[i].draw();
        }

        drawLines();
        requestAnimationFrame(animate);
    }

    initParticles();
    animate();
});
