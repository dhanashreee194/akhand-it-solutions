(function () {
  "use strict";

  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var progress = document.createElement("div");
  progress.className = "tech-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.appendChild(progress);

  function onScroll() {
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    var ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    progress.style.width = Math.min(100, Math.max(0, ratio * 100)) + "%";
  }
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var hero = document.getElementById("hero");
  if (hero) {
    var caption = hero.querySelector(".caption");
    if (caption && !caption.querySelector(".tech-kicker")) {
      var kicker = document.createElement("div");
      kicker.className = "tech-kicker";
      var dot = document.createElement("b");
      dot.setAttribute("aria-hidden", "true");
      kicker.appendChild(dot);
      kicker.appendChild(document.createTextNode("Software studio"));
      caption.insertBefore(kicker, caption.firstChild);
    }
  }

  var audio = null;
  var soundOn = false;
  var energy = 0;

  function paintSoundButton(button, on) {
    button.classList.toggle("is-on", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
    button.setAttribute("aria-label", on ? "Mute sound" : "Play sound");
    button.innerHTML = on
      ? '<i class="bi bi-volume-up-fill"></i>'
      : '<i class="bi bi-volume-mute-fill"></i>';
  }

  function ensureAudio() {
    if (audio) return audio;
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    var context = new AudioCtx();
    var master = context.createGain();
    master.gain.value = 0;
    var analyser = context.createAnalyser();
    analyser.fftSize = 256;
    master.connect(analyser);
    analyser.connect(context.destination);

    var noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    var noiseData = noiseBuffer.getChannelData(0);
    for (var n = 0; n < noiseData.length; n++) noiseData[n] = Math.random() * 2 - 1;

    var tone = context.createBiquadFilter();
    tone.type = "bandpass";
    tone.frequency.value = 1600;
    tone.Q.value = 0.8;
    tone.connect(master);

    var steps = [
      { kick: 1, hat: 1, blip: 0 },
      { kick: 0, hat: 0, blip: 0 },
      { kick: 0, hat: 1, blip: 1 },
      { kick: 0, hat: 0, blip: 0 },
      { kick: 0, hat: 1, blip: 0 },
      { kick: 0, hat: 0, blip: 1 },
      { kick: 0, hat: 1, blip: 0 },
      { kick: 0, hat: 1, blip: 0 },
      { kick: 1, hat: 1, blip: 0 },
      { kick: 0, hat: 0, blip: 1 },
      { kick: 0, hat: 1, blip: 0 },
      { kick: 0, hat: 0, blip: 0 },
      { kick: 0, hat: 1, blip: 1 },
      { kick: 0, hat: 0, blip: 0 },
      { kick: 1, hat: 1, blip: 0 },
      { kick: 0, hat: 0, blip: 1 }
    ];
    var tones = [880, 1174.66, 1567.98, 987.77];
    var step = 0;
    var toneStep = 0;

    function pulse(time, freq, type, peak, dur, dest) {
      var osc = context.createOscillator();
      var amp = context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, time);
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.exponentialRampToValueAtTime(peak, time + 0.006);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(amp);
      amp.connect(dest);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }

    var timer = window.setInterval(function () {
      if (!soundOn || context.state !== "running") return;
      var now = context.currentTime + 0.03;
      var hit = steps[step % steps.length];
      step += 1;
      if (hit.kick) {
        var kick = context.createOscillator();
        var kickAmp = context.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(170, now);
        kick.frequency.exponentialRampToValueAtTime(46, now + 0.09);
        kickAmp.gain.setValueAtTime(0.2, now);
        kickAmp.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
        kick.connect(kickAmp);
        kickAmp.connect(master);
        kick.start(now);
        kick.stop(now + 0.15);
        pulse(now, 55, "sine", 0.08, 0.07, master);
      }
      if (hit.hat) {
        var src = context.createBufferSource();
        var hatFilter = context.createBiquadFilter();
        var hatAmp = context.createGain();
        src.buffer = noiseBuffer;
        hatFilter.type = "highpass";
        hatFilter.frequency.value = 7200;
        hatAmp.gain.setValueAtTime(0.045, now);
        hatAmp.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
        src.connect(hatFilter);
        hatFilter.connect(hatAmp);
        hatAmp.connect(master);
        src.start(now);
        src.stop(now + 0.04);
      }
      if (hit.blip) {
        pulse(now, tones[toneStep % tones.length], "square", 0.035, 0.05, tone);
        toneStep += 1;
      }
    }, 132);

    audio = { context: context, master: master, analyser: analyser, bins: new Uint8Array(analyser.frequencyBinCount), timer: timer };
    return audio;
  }

  function setSound(on) {
    var engine = ensureAudio();
    var button = document.getElementById("sound-toggle");
    if (!engine) return;
    soundOn = on;
    if (button) paintSoundButton(button, on);
    try { sessionStorage.setItem("akhanda-sound", on ? "on" : "off"); } catch (error) {}
    if (on) {
      var start = function () {
        engine.master.gain.cancelScheduledValues(engine.context.currentTime);
        engine.master.gain.linearRampToValueAtTime(0.42, engine.context.currentTime + 0.8);
      };
      if (engine.context.state === "suspended") {
        engine.context.resume().then(start);
      } else {
        start();
      }
    } else {
      engine.master.gain.cancelScheduledValues(engine.context.currentTime);
      engine.master.gain.linearRampToValueAtTime(0, engine.context.currentTime + 0.25);
    }
  }

  if (hero) {
    var themeButton = document.getElementById("darkmode-button");
    if (themeButton && !document.getElementById("sound-toggle")) {
      var soundButton = document.createElement("button");
      soundButton.id = "sound-toggle";
      soundButton.type = "button";
      paintSoundButton(soundButton, false);
      themeButton.parentNode.insertBefore(soundButton, themeButton);
      soundButton.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        setSound(!soundOn);
      });
    }
    function armSound(event) {
      if (event.target.closest && event.target.closest("#sound-toggle")) return;
      document.removeEventListener("pointerdown", armSound);
      var saved = "on";
      try { saved = sessionStorage.getItem("akhanda-sound") || "on"; } catch (error) {}
      if (saved !== "off" && !soundOn) setSound(true);
    }
    document.addEventListener("pointerdown", armSound);
  }

  if (hero && hero.querySelector(".dev-slide")) {
    var slides = hero.querySelectorAll(".dev-slide");
    var tabs = hero.querySelectorAll(".dev-steps [role='tab']");
    var meter = hero.querySelector(".dev-meter span");
    var status = document.getElementById("dev-status");
    var notes = [
      "Shaping the brief",
      "Assembling the interface",
      "Writing the system",
      "Shipping to production"
    ];
    var slideIndex = 0;
    var dwell = 6400;
    var started = performance.now();

    function showSlide(next) {
      slideIndex = (next + slides.length) % slides.length;
      Array.prototype.forEach.call(slides, function (slide, i) {
        var on = i === slideIndex;
        slide.classList.toggle("is-active", on);
        slide.hidden = !on;
      });
      Array.prototype.forEach.call(tabs, function (tab, i) {
        var on = i === slideIndex;
        tab.classList.toggle("is-active", on);
        tab.setAttribute("aria-selected", on ? "true" : "false");
        tab.tabIndex = on ? 0 : -1;
      });
      if (status) status.textContent = notes[slideIndex];
      started = performance.now();
    }

    Array.prototype.forEach.call(tabs, function (tab, i) {
      tab.addEventListener("click", function () { showSlide(i); });
    });

    function playBuild(now) {
      var progress = Math.min(1, (now - started) / dwell);
      if (meter) meter.style.transform = "scaleX(" + progress + ")";
      if (audio && soundOn) {
        audio.analyser.getByteFrequencyData(audio.bins);
        var sum = 0;
        var count = Math.min(16, audio.bins.length);
        for (var b = 0; b < count; b++) sum += audio.bins[b];
        energy += ((sum / count) / 255 - energy) * 0.12;
      } else {
        energy += (0.16 - energy) * 0.04;
      }
      hero.style.setProperty("--beat", energy.toFixed(3));
      if (!reduceMotion && progress >= 1) showSlide(slideIndex + 1);
      requestAnimationFrame(playBuild);
    }
    requestAnimationFrame(playBuild);
  }

  if (finePointer && !reduceMotion) {
    document.body.classList.add("tech-cursor-on");

    var cursorDot = document.createElement("div");
    cursorDot.className = "tech-cursor-dot";
    var cursorRing = document.createElement("div");
    cursorRing.className = "tech-cursor-ring";
    document.body.appendChild(cursorDot);
    document.body.appendChild(cursorRing);

    var trails = [];
    for (var i = 0; i < 6; i++) {
      var trail = document.createElement("div");
      trail.className = "tech-cursor-trail t" + (i + 1);
      document.body.appendChild(trail);
      trails.push({ el: trail, x: 0, y: 0 });
    }

    var mouseX = window.innerWidth / 2;
    var mouseY = window.innerHeight / 2;
    var ringX = mouseX;
    var ringY = mouseY;
    var visible = false;

    document.addEventListener("mousemove", function (event) {
      mouseX = event.clientX;
      mouseY = event.clientY;
      if (!visible) {
        visible = true;
        ringX = mouseX;
        ringY = mouseY;
        trails.forEach(function (item) {
          item.x = mouseX;
          item.y = mouseY;
        });
      }
      cursorDot.style.transform = "translate3d(" + mouseX + "px," + mouseY + "px,0)";

      var field = event.target.closest("input, textarea, select, #darkmode-button");
      document.body.classList.toggle("tech-cursor-hide", Boolean(field));
      var hot = event.target.closest("a, button, .icon-box, .list-wrap, .btn-get-started, .portfolio-wrap");
      document.body.classList.toggle("tech-cursor-hot", Boolean(hot) && !field);
    }, { passive: true });

    document.addEventListener("mouseleave", function () {
      document.body.classList.add("tech-cursor-hide");
    });
    document.addEventListener("mouseenter", function () {
      document.body.classList.remove("tech-cursor-hide");
    });

    function tick() {
      ringX += (mouseX - ringX) * 0.18;
      ringY += (mouseY - ringY) * 0.18;
      cursorRing.style.transform = "translate3d(" + ringX + "px," + ringY + "px,0)";

      var prevX = mouseX;
      var prevY = mouseY;
      trails.forEach(function (item) {
        item.x += (prevX - item.x) * 0.28;
        item.y += (prevY - item.y) * 0.28;
        item.el.style.transform = "translate3d(" + item.x + "px," + item.y + "px,0)";
        prevX = item.x;
        prevY = item.y;
      });
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);

    if (hero) {
      hero.addEventListener("mousemove", function (event) {
        var rect = hero.getBoundingClientRect();
        hero.style.setProperty("--px", String((event.clientX - rect.left) / rect.width));
        hero.style.setProperty("--py", String((event.clientY - rect.top) / rect.height));
      }, { passive: true });
    }

    document.querySelectorAll(".icon-box, .list-wrap, .stats-item").forEach(function (card) {
      card.addEventListener("mousemove", function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        var rotateX = (0.5 - py) * 8;
        var rotateY = (px - 0.5) * 10;
        card.style.transform = "perspective(900px) rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) translateY(-6px)";
        card.style.setProperty("--glow-x", (px * 100) + "%");
        card.style.setProperty("--glow-y", (py * 100) + "%");
      });
      card.addEventListener("mouseleave", function () {
        card.style.transform = "";
      });
    });

    document.querySelectorAll(".btn-get-started, .fill-btn").forEach(function (button) {
      button.addEventListener("mousemove", function (event) {
        var rect = button.getBoundingClientRect();
        var dx = event.clientX - (rect.left + rect.width / 2);
        var dy = event.clientY - (rect.top + rect.height / 2);
        button.style.transform = "translate(" + (dx * 0.22) + "px," + (dy * 0.28) + "px)";
      });
      button.addEventListener("mouseleave", function () {
        button.style.transform = "";
      });
    });
  }

  var serviceRow = document.querySelector("#services .row");
  if (serviceRow && serviceRow.dataset.slider !== "on") {
    serviceRow.dataset.slider = "on";
    Array.prototype.slice.call(serviceRow.children).forEach(function (item) {
      var copy = item.cloneNode(true);
      copy.querySelectorAll("[data-aos]").forEach(function (node) {
        node.removeAttribute("data-aos");
      });
      copy.removeAttribute("data-aos");
      serviceRow.appendChild(copy);
    });
    serviceRow.classList.add("service-track");
    if (serviceRow.parentElement) {
      serviceRow.parentElement.classList.add("service-viewport");
    }
  }

  if (!reduceMotion) {
    var wipe = document.createElement("div");
    wipe.className = "tech-wipe";
    wipe.setAttribute("aria-hidden", "true");
    var wipeDot = document.createElement("span");
    wipe.appendChild(wipeDot);
    document.body.appendChild(wipe);

    document.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      var link = event.target.closest("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      var href = link.getAttribute("href");
      if (!href || href.charAt(0) === "#" || href.indexOf("mailto:") === 0 || href.indexOf("tel:") === 0 || href.indexOf("javascript:") === 0) {
        return;
      }
      var url;
      try {
        url = new URL(link.href, window.location.href);
      } catch (error) {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.hash) return;

      event.preventDefault();
      wipe.classList.add("is-covering");
      window.setTimeout(function () {
        window.location.href = url.href;
      }, 420);
    });
  }
})();
