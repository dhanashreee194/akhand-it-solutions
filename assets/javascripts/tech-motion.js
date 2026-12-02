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

  var energy = 0;

  if (hero && hero.querySelector(".dev-slide")) {
    var slides = hero.querySelectorAll(".dev-slide");
    var tabs = hero.querySelectorAll(".dev-steps [role='tab']");
    var meter = hero.querySelector(".dev-meter span");
    var status = document.getElementById("dev-status");
    var plain = document.getElementById("dev-plain");
    var labels = ["Listening", "Showing the look", "Building it", "Going live"];
    var notes = [
      "We start by listening to what you need, and who it is for.",
      "You see the screens before we build, so you can say what feels right.",
      "We make the real app, website, or software, and you can check it as it grows.",
      "We put it live for your customers, and we stay on after it launches."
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
      if (status) status.textContent = labels[slideIndex];
      if (plain) plain.textContent = notes[slideIndex];
      started = performance.now();
    }

    Array.prototype.forEach.call(tabs, function (tab, i) {
      tab.addEventListener("click", function () { showSlide(i); });
    });

    function playBuild(now) {
      var progress = Math.min(1, (now - started) / dwell);
      if (meter) meter.style.transform = "scaleX(" + progress + ")";
      energy += (0.16 - energy) * 0.04;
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
      copy.classList.add("service-clone");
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

  if (!reduceMotion && "IntersectionObserver" in window) {
    var blocks = document.querySelectorAll(".studio-band, #main > section, #main > .section, #footer");
    var seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        seen.unobserve(entry.target);
      });
    }, { threshold: 0.14, rootMargin: "0px 0px -8% 0px" });

    Array.prototype.forEach.call(blocks, function (block) {
      var line = document.createElement("span");
      line.className = "reveal-line";
      line.setAttribute("aria-hidden", "true");
      block.insertBefore(line, block.firstChild);

      var kids = Array.prototype.filter.call(block.children, function (child) {
        return !child.classList.contains("reveal-line");
      });
      var host = block;
      if (kids.length === 1) {
        var only = kids[0];
        host = only.classList.contains("container") ? only : (only.querySelector(".container") || only);
      }
      host.classList.add("reveal-pieces");

      var rect = block.getBoundingClientRect();
      var onScreen = rect.top < window.innerHeight * 0.86 && rect.bottom > 40;
      block.classList.add("reveal");
      if (onScreen) block.classList.add("is-in");
      else seen.observe(block);
    });
  }

  var chatAnswers = [
    {
      q: "What do you do?",
      a: "We design and build websites, apps, and software. The work should look like your business, not a copy of everyone else's."
    },
    {
      q: "How do we start?",
      a: "You tell us what you need. We listen, show you how it will look, build it in steps you can review, then put it live."
    },
    {
      q: "What is Estate Manager?",
      a: "Estate Manager is our product for builders and real-estate companies. One login covers the site, materials, labour, leads, bookings, and payments."
    },
    {
      q: "What can you build?",
      a: "Mobile apps, websites, custom software, and digital marketing. Students can also join us for internships on real projects."
    },
    {
      q: "Where are you?",
      a: "6024, Roonghta shopping hub, Indira nagar tunnel, Nashik. Email info@akhanditsolutions.com or call +91 70216 58132."
    },
    {
      q: "How do I get a quote?",
      a: "Use Get Quotes in the menu, or send the contact form. Tell us what you want built and we will reply with a way to start."
    }
  ];

  var chatRoot = document.createElement("div");
  chatRoot.className = "ak-chat";
  var chatToggle = document.createElement("button");
  chatToggle.type = "button";
  chatToggle.className = "ak-chat-toggle";
  chatToggle.setAttribute("aria-expanded", "false");
  chatToggle.setAttribute("aria-controls", "ak-chat-panel");
  chatToggle.innerHTML = '<i class="bi bi-chat-dots-fill" aria-hidden="true"></i><span>Ask us</span>';
  var chatPanel = document.createElement("div");
  chatPanel.className = "ak-chat-panel";
  chatPanel.id = "ak-chat-panel";
  chatPanel.hidden = true;
  var chatHead = document.createElement("div");
  chatHead.className = "ak-chat-head";
  chatHead.innerHTML = "<strong>Ask Akhand</strong><p>Pick a question. The answers are ready.</p>";
  var chatClose = document.createElement("button");
  chatClose.type = "button";
  chatClose.className = "ak-chat-close";
  chatClose.setAttribute("aria-label", "Close chat");
  chatClose.innerHTML = '<i class="bi bi-x-lg" aria-hidden="true"></i>';
  chatHead.appendChild(chatClose);
  var chatLog = document.createElement("div");
  chatLog.className = "ak-chat-log";
  var hello = document.createElement("p");
  hello.className = "ak-chat-bot";
  hello.textContent = "Hello. I can answer the questions people usually ask before they call us.";
  chatLog.appendChild(hello);
  var chatList = document.createElement("div");
  chatList.className = "ak-chat-list";
  chatAnswers.forEach(function (item) {
    var ask = document.createElement("button");
    ask.type = "button";
    ask.textContent = item.q;
    ask.addEventListener("click", function () {
      var mine = document.createElement("p");
      mine.className = "ak-chat-me";
      mine.textContent = item.q;
      var reply = document.createElement("p");
      reply.className = "ak-chat-bot";
      reply.textContent = item.a;
      chatLog.appendChild(mine);
      chatLog.appendChild(reply);
      chatLog.scrollTop = chatLog.scrollHeight;
    });
    chatList.appendChild(ask);
  });
  chatPanel.appendChild(chatHead);
  chatPanel.appendChild(chatLog);
  chatPanel.appendChild(chatList);
  chatRoot.appendChild(chatPanel);
  chatRoot.appendChild(chatToggle);
  document.body.appendChild(chatRoot);

  function setChat(open) {
    chatPanel.hidden = !open;
    chatToggle.setAttribute("aria-expanded", open ? "true" : "false");
    chatRoot.classList.toggle("is-open", open);
  }
  chatToggle.addEventListener("click", function () { setChat(chatPanel.hidden); });
  chatClose.addEventListener("click", function () { setChat(false); });
})();
