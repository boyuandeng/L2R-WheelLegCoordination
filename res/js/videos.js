(() => {
  'use strict';

  // Keep the third-party player off the page until the visitor requests it.
  const overview = document.getElementById('overview-link');
  overview.addEventListener('click', event => {
    if (event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
    event.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = 'https://www.youtube-nocookie.com/embed/-rdQHBsQ1Ls?autoplay=1&rel=0';
    frame.title = 'Fall recovery with wheel-leg coordination';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    overview.replaceWith(frame);
    frame.focus();
  });

  const videos = Array.from(document.querySelectorAll('video[data-src]'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const manuallyPaused = new WeakSet();
  const pausedByPage = new WeakSet();
  const pending = new Map();

  function attach(video) {
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
  }

  // Keep native controls usable even in browsers without visibility tracking.
  if (!('IntersectionObserver' in window)) {
    videos.forEach(attach);
    return;
  }

  function pause(video) {
    if (!video.paused) {
      pausedByPage.add(video);
      video.pause();
    }
  }

  function sync(video) {
    clearTimeout(pending.get(video));
    pending.delete(video);
    if (document.pictureInPictureElement === video || document.fullscreenElement === video) return;
    if (!visible.has(video) || document.hidden) {
      pause(video);
      return;
    }

    attach(video);
    if (manuallyPaused.has(video) || reducedMotion.matches || navigator.connection?.saveData) return;
    if (!video.paused) return;

    // Let a fast scroll pass without starting downloads for every row.
    pending.set(video, setTimeout(() => {
      pending.delete(video);
      if (manuallyPaused.has(video) || !video.paused) return;
      video.muted = true;
      video.play().catch(() => {
        // Autoplay can be blocked. The visitor can still use the play button.
      });
    }, 180));
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.1) visible.add(entry.target);
      else visible.delete(entry.target);
      sync(entry.target);
    }
  }, { threshold: [0, 0.1] });

  for (const video of videos) {
    video.addEventListener('pause', () => {
      if (!pausedByPage.delete(video) && !video.ended) manuallyPaused.add(video);
    });
    video.addEventListener('play', () => manuallyPaused.delete(video));
    video.addEventListener('leavepictureinpicture', () => sync(video));
    observer.observe(video);
  }

  const syncAll = () => videos.forEach(sync);
  document.addEventListener('visibilitychange', syncAll);
  document.addEventListener('fullscreenchange', syncAll);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) videos.forEach(pause);
    syncAll();
  });
})();
