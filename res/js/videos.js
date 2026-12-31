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

  // Playback always requires a user gesture, even after scrolling back.
  const videos = Array.from(document.querySelectorAll('video'));

  for (const video of videos) {
    const player = document.createElement('div');
    player.className = 'clip-player';
    video.before(player);
    player.append(video);

    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'play-cover';
    play.setAttribute('aria-label', 'Play ' + video.getAttribute('aria-label'));
    player.append(play);
    play.addEventListener('click', () => {
      video.play().catch(() => { play.hidden = false; });
    });
    video.addEventListener('play', () => {
      if (document.activeElement === play) video.focus({preventScroll: true});
      play.hidden = true;
    });
    video.addEventListener('pause', () => { play.hidden = false; });
  }

  function pause(video) {
    if (video !== document.pictureInPictureElement && !video.paused) video.pause();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting && document.fullscreenElement !== target) pause(target);
      }
    });
    videos.forEach(video => observer.observe(video));
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videos.forEach(pause);
  });
})();
