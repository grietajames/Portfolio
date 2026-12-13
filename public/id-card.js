(() => {
const printButton = document.querySelector("[data-print-card]");

if (printButton) {
  printButton.addEventListener("click", () => window.print());
}

const swingCards = document.querySelectorAll("[data-swing-card]");

for (const swingCard of swingCards) {
  const swingZone = swingCard.parentElement;
  const photo = swingCard.querySelector(swingCard.dataset.swingSurface);

  if (swingZone && photo) {
    const initialTetherLength = Number(swingCard.dataset.tetherLength) || 38;
    const maxAngle = 1.2;
    const gravity = 1800;
    const radialSpring = 90;
    const radialDamping = 18;
    const reducedMotion = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const angularDamping = reducedMotion ? 2.4 : 0.82;
    let angle = 0;
    let angularVelocity = 0;
    let extension = 0;
    let radialVelocity = 0;
    let isDragging = false;
    let activePointerId = null;
    let grabOffsetX = 0;
    let grabOffsetY = 0;
    let lastPointerAngle = 0;
    let lastPointerTime = 0;
    let animationFrame = 0;
    let lastFrameTime = 0;

    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
    const normalizeAngle = (value) => Math.atan2(Math.sin(value), Math.cos(value));
    const photoHeight = () => photo.offsetHeight || photo.getBoundingClientRect().height;
    const restLength = () => initialTetherLength + photoHeight() / 2;
    const currentLength = () => restLength() + extension;

    function render() {
      swingCard.style.setProperty("--swing-angle", `${angle}rad`);
      swingCard.style.setProperty("--tether-length", `${initialTetherLength + extension}px`);
    }

    function stopAnimation() {
      if (animationFrame) {
        window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
      }
      lastFrameTime = 0;
    }

    function animate(frameTime) {
      animationFrame = 0;
      if (isDragging) return;

      if (!lastFrameTime) lastFrameTime = frameTime;
      const elapsed = Math.min((frameTime - lastFrameTime) / 1000, 0.04);
      lastFrameTime = frameTime;
      const steps = Math.max(1, Math.ceil(elapsed / 0.008));
      const step = elapsed / steps;

      for (let index = 0; index < steps; index += 1) {
        const angularAcceleration = -(gravity / Math.max(currentLength(), 1)) * Math.sin(angle)
          - angularDamping * angularVelocity;
        angularVelocity += angularAcceleration * step;
        angle += angularVelocity * step;

        if (Math.abs(angle) > maxAngle) {
          angle = Math.sign(angle) * maxAngle;
          angularVelocity *= -0.32;
        }

        const radialAcceleration = -radialSpring * extension - radialDamping * radialVelocity;
        radialVelocity += radialAcceleration * step;
        extension += radialVelocity * step;

        if (extension < -18 || extension > 180) {
          extension = clamp(extension, -18, 180);
          radialVelocity *= -0.28;
        }
      }

      render();

      if (
        Math.abs(angle) < 0.002
        && Math.abs(angularVelocity) < 0.008
        && Math.abs(extension) < 0.25
        && Math.abs(radialVelocity) < 1
      ) {
        angle = 0;
        angularVelocity = 0;
        extension = 0;
        radialVelocity = 0;
        lastFrameTime = 0;
        render();
        return;
      }

      animationFrame = window.requestAnimationFrame(animate);
    }

    function startAnimation() {
      stopAnimation();
      animationFrame = window.requestAnimationFrame(animate);
    }

    function pointerDown(event) {
      if (!event.isPrimary || (event.pointerType === "mouse" && event.button !== 0)) return;

      const photoRect = photo.getBoundingClientRect();
      const centerX = photoRect.left + photoRect.width / 2;
      const centerY = photoRect.top + photoRect.height / 2;
      const screenOffsetX = event.clientX - centerX;
      const screenOffsetY = event.clientY - centerY;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);

      grabOffsetX = cosine * screenOffsetX + sine * screenOffsetY;
      grabOffsetY = -sine * screenOffsetX + cosine * screenOffsetY;
      lastPointerAngle = angle;
      lastPointerTime = event.timeStamp;
      angularVelocity = 0;
      radialVelocity = 0;
      isDragging = true;
      activePointerId = event.pointerId;
      stopAnimation();
      swingCard.classList.add("is-dragging");
      swingCard.setPointerCapture(event.pointerId);
      event.preventDefault();
    }

    function pointerMove(event) {
      if (!isDragging || event.pointerId !== activePointerId) return;

      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);
      const centerX = event.clientX - (cosine * grabOffsetX - sine * grabOffsetY);
      const centerY = event.clientY - (sine * grabOffsetX + cosine * grabOffsetY);
      const zoneRect = swingZone.getBoundingClientRect();
      const dx = centerX - (zoneRect.left + zoneRect.width / 2);
      const dy = centerY - zoneRect.top;
      const length = Math.hypot(dx, dy);
      const nextAngle = clamp(Math.atan2(dx, dy), -maxAngle, maxAngle);
      const nextExtension = clamp(length - restLength(), -18, 180);
      const elapsed = Math.max((event.timeStamp - lastPointerTime) / 1000, 0.001);

      angularVelocity = clamp(normalizeAngle(nextAngle - lastPointerAngle) / elapsed, -8, 8);
      radialVelocity = clamp((nextExtension - extension) / elapsed, -900, 900);
      angle = nextAngle;
      extension = nextExtension;
      lastPointerAngle = angle;
      lastPointerTime = event.timeStamp;
      render();
      event.preventDefault();
    }

    function pointerUp(event) {
      if (!isDragging || event.pointerId !== activePointerId) return;

      isDragging = false;
      swingCard.classList.remove("is-dragging");
      if (swingCard.hasPointerCapture(event.pointerId)) {
        swingCard.releasePointerCapture(event.pointerId);
      }
      activePointerId = null;
      startAnimation();
    }

    swingCard.addEventListener("pointerdown", pointerDown);
    swingCard.addEventListener("pointermove", pointerMove);
    swingCard.addEventListener("pointerup", pointerUp);
    swingCard.addEventListener("pointercancel", pointerUp);
    swingCard.addEventListener("keydown", (event) => {
      let handled = true;

      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const direction = event.key === "ArrowLeft" ? -1 : 1;
        angle = clamp(angle + direction * 0.12, -maxAngle, maxAngle);
        angularVelocity += direction * 1.4;
      } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        extension = clamp(extension + direction * 16, -18, 180);
        radialVelocity += direction * 100;
      } else {
        handled = false;
      }

      if (handled) {
        event.preventDefault();
        render();
        startAnimation();
      }
    });

    render();
  }
}
})();
