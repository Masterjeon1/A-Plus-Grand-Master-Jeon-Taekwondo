        (() => {
            const slideshow = document.querySelector('.hero-slideshow');
            const slides = slideshow?.querySelector('.hero-slides');
            const slideshowToggle = document.querySelector('.hero-slideshow-toggle');
            const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
            let slideIndex = 0;
            let slideshowTimer;
            let slideshowPaused = false;

            function stopSlideshow() {
                clearInterval(slideshowTimer);
                slideshowTimer = null;
                slideshowToggle.textContent = 'Play slideshow';
            }

            function resetToStart() {
                slides.style.transition = 'none';
                slideIndex = 0;
                slides.style.transform = 'translateX(0)';
                slides.offsetWidth;
                slides.style.transition = '';
            }

            function advanceSlide() {
                if (slideIndex >= slides.children.length - 1) resetToStart();
                slideIndex += 1;
                slides.style.transform = `translateX(-${slideIndex * 100}%)`;
                slideshow.classList.add('is-flashing');
            }

            function startSlideshow() {
                slideshowToggle.textContent = 'Pause slideshow';
                clearInterval(slideshowTimer);
                slideshowTimer = setInterval(advanceSlide, 2000);
            }

            if (slideshow && slides && slideshowToggle) {
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) return;
                if (slideIndex >= slides.children.length - 1) resetToStart();
                if (!slideshowPaused && !reducedMotion.matches) startSlideshow();
            });
            slideshow.addEventListener('animationend', () => slideshow.classList.remove('is-flashing'));
            slideshowToggle.addEventListener('click', () => {
                slideshowPaused = !slideshowPaused;
                if (slideshowPaused) stopSlideshow();
                else startSlideshow();
            });
            function updateSlideshowMotion() {
                if (reducedMotion.matches) {
                    stopSlideshow();
                    slideshow.classList.remove('is-flashing');
                    if (slideIndex === slides.children.length - 1) {
                        slideIndex = 0;
                        slides.style.transform = 'translateX(0)';
                    }
                    slideshowToggle.hidden = true;
                } else {
                    slideshowToggle.hidden = false;
                    if (!slideshowPaused && !slideshowTimer) startSlideshow();
                }
            }
            reducedMotion.addEventListener('change', updateSlideshowMotion);
            updateSlideshowMotion();
            }

            const masterPhoto = document.querySelector('.master-photo');
            masterPhoto?.addEventListener('click', () => {
                masterPhoto.setAttribute('aria-pressed', masterPhoto.getAttribute('aria-pressed') === 'false' ? 'true' : 'false');
            });

            const aboutDropdown = document.querySelector('.nav-dropdown');
            let aboutOpenedByHover = false;
            aboutDropdown.addEventListener('pointerenter', event => {
                if (event.pointerType === 'mouse' && !aboutDropdown.open) {
                    aboutDropdown.open = true;
                    aboutOpenedByHover = true;
                }
            });
            aboutDropdown.addEventListener('pointerleave', event => {
                if (event.pointerType === 'mouse' && aboutOpenedByHover && !aboutDropdown.contains(document.activeElement)) {
                    aboutDropdown.open = false;
                    aboutOpenedByHover = false;
                }
            });
            aboutDropdown.addEventListener('focusout', event => {
                if (aboutOpenedByHover && !aboutDropdown.contains(event.relatedTarget) && !aboutDropdown.matches(':hover')) {
                    aboutDropdown.open = false;
                    aboutOpenedByHover = false;
                }
            });
            document.addEventListener('click', event => {
                if (!aboutDropdown.contains(event.target) || event.target.closest('.nav-dropdown-menu a')) {
                    aboutDropdown.open = false;
                    aboutOpenedByHover = false;
                }
            });
            window.addEventListener('scroll', () => {
                aboutDropdown.open = false;
                aboutOpenedByHover = false;
            }, { passive: true });

            const revealableSectionIds = new Set(['instructors', 'black-belt-leaders']);

            function showSelectedSection(id) {
                revealableSectionIds.forEach(sectionId => {
                    const section = document.getElementById(sectionId);
                    if (section) section.hidden = sectionId !== id;
                });
            }

            document.querySelectorAll('a[href]').forEach(link => {
                const url = new URL(link.href, window.location.href);
                const id = url.hash.slice(1);
                if (url.origin === window.location.origin && url.pathname === window.location.pathname && revealableSectionIds.has(id)) {
                    link.addEventListener('click', () => showSelectedSection(id));
                }
            });

            function showSectionFromHash() {
                const id = window.location.hash.slice(1);
                showSelectedSection(id);
                if (revealableSectionIds.has(id)) {
                    document.getElementById(id)?.scrollIntoView();
                }
            }

            window.addEventListener('hashchange', showSectionFromHash);
            showSectionFromHash();

            const button = document.getElementById('music-toggle');
            const status = document.getElementById('music-status');
            const introductionVideo = document.getElementById('introduction-video');
            const classVideo = document.getElementById('dojang-class-action-video');
            const videoButton = document.getElementById('class-action-soundtrack');
            const melody = [69, 72, 74, 76, 79, 76, 74, 72, 69, 72, 74, 79, 81, 79, 76, 74];
            const bass = [45, 52, 48, 55];
            const beatLength = 0.48;
            let audio;
            let masterGain;
            let scheduler;
            let nextNoteTime = 0;
            let step = 0;
            let videoMusicActive = false;
            let videoWasMuted = false;

            function playNote(midiNote, start, duration, volume, type) {
                const oscillator = audio.createOscillator();
                const envelope = audio.createGain();
                oscillator.type = type;
                oscillator.frequency.value = 440 * (2 ** ((midiNote - 69) / 12));
                envelope.gain.setValueAtTime(0.0001, start);
                envelope.gain.exponentialRampToValueAtTime(volume, start + 0.025);
                envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
                oscillator.connect(envelope);
                envelope.connect(masterGain);
                oscillator.start(start);
                oscillator.stop(start + duration + 0.02);
            }

            function scheduleNotes() {
                while (nextNoteTime < audio.currentTime + 0.1) {
                    playNote(melody[step % melody.length], nextNoteTime, 0.38, 0.12, 'triangle');
                    if (step % 4 === 0) {
                        playNote(bass[(step / 4) % bass.length], nextNoteTime, 0.85, 0.045, 'sine');
                    }
                    step += 1;
                    nextNoteTime += beatLength;
                }
            }

            function setPlaying(playing) {
                button.textContent = playing ? '♫ Pause music' : '♫ Play music';
                button.setAttribute('aria-pressed', String(playing));
                status.textContent = playing ? 'Music is playing' : 'Music is off';
                const soundtrackPlaying = playing && videoMusicActive;
                if (videoButton) {
                    videoButton.textContent = soundtrackPlaying ? '♫ Stop soundtrack' : '♫ Play with music';
                    videoButton.setAttribute('aria-pressed', String(soundtrackPlaying));
                }
            }

            async function startMusic() {
                introductionVideo?.pause();
                if (!audio) {
                    const AudioContext = window.AudioContext;
                    if (!AudioContext) throw new Error('Web Audio is not supported');
                    audio = new AudioContext();
                    masterGain = audio.createGain();
                    masterGain.gain.value = 0.18;
                    masterGain.connect(audio.destination);
                }

                if (audio.state !== 'running') {
                    await audio.resume();
                    nextNoteTime = audio.currentTime + 0.05;
                    scheduleNotes();
                    scheduler = setInterval(scheduleNotes, 25);
                }
                setPlaying(true);
            }

            async function stopMusic() {
                clearInterval(scheduler);
                scheduler = undefined;
                if (videoMusicActive) {
                    videoMusicActive = false;
                    classVideo.muted = videoWasMuted;
                }
                if (audio && audio.state === 'running') await audio.suspend();
                setPlaying(false);
            }

            async function reportPlaybackError(error, message) {
                clearInterval(scheduler);
                scheduler = undefined;
                if (videoMusicActive) classVideo.muted = videoWasMuted;
                videoMusicActive = false;
                setPlaying(false);
                status.textContent = message;
                console.error(message, error);
                if (audio && audio.state === 'running') {
                    try {
                        await audio.suspend();
                    } catch (suspendError) {
                        console.error('Could not suspend background music after playback failed:', suspendError);
                    }
                }
            }

            button.addEventListener('click', async () => {
                try {
                    if (audio && audio.state === 'running') {
                        await stopMusic();
                    } else {
                        await startMusic();
                    }
                } catch (error) {
                    await reportPlaybackError(error, 'Background music could not start in this browser');
                }
            });

            videoButton?.addEventListener('click', async () => {
                try {
                    if (videoMusicActive) {
                        await stopMusic();
                        return;
                    }
                    videoWasMuted = classVideo.muted;
                    classVideo.muted = true;
                    await startMusic();
                    if (classVideo.paused) await classVideo.play();
                    videoMusicActive = true;
                    setPlaying(true);
                } catch (error) {
                    classVideo.muted = videoWasMuted;
                    await reportPlaybackError(error, 'Video soundtrack could not start');
                }
            });

            introductionVideo?.addEventListener('play', () => {
                classVideo?.pause();
                if (audio && audio.state === 'running') {
                    stopMusic().catch(error => reportPlaybackError(error, 'Background music could not stop'));
                }
            });
            classVideo?.addEventListener('play', () => introductionVideo?.pause());
            classVideo?.addEventListener('pause', () => {
                if (videoMusicActive && !classVideo.ended) {
                    stopMusic().catch(error => reportPlaybackError(error, 'Video soundtrack could not stop'));
                }
            });
            classVideo?.addEventListener('ended', () => {
                if (videoMusicActive) {
                    stopMusic().catch(error => reportPlaybackError(error, 'Video soundtrack could not stop'));
                }
            });
        })();
