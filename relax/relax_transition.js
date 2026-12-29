// relax/relax-transition.js
// Transisi visual (fade to black) & audio (fade out / fade in) antar halaman Serenity

(function () {
  const FADE_DURATION = 850; // ms (durasi gelap & pengecilan suara)
  let isLeaving = false;

  // 1. Buat layer hitam transisi secepat mungkin
  const style = document.createElement("style");
  style.textContent = `
    #serenity-fade-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: #060711;
      opacity: 1;
      pointer-events: none;
      transition: opacity ${FADE_DURATION}ms cubic-bezier(0.4, 0, 0.2, 1);
    }
    #serenity-fade-overlay.is-hidden {
      opacity: 0;
    }
    #serenity-fade-overlay.is-blocking {
      pointer-events: auto;
    }
  `;
  document.head.appendChild(style);

  const overlay = document.createElement("div");
  overlay.id = "serenity-fade-overlay";
  overlay.setAttribute("aria-hidden", "true");

  function mountOverlay() {
    if (!overlay.parentNode && document.body) {
      document.body.appendChild(overlay);
    }
  }

  function revealPage() {
    mountOverlay();
    isLeaving = false;
    overlay.classList.remove("is-blocking");
    // Beri jeda 2 frame agar browser sempat render CSS transisi fade in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.classList.add("is-hidden");
      });
    });
    fadeInMedia(FADE_DURATION);
  }

  // 2. Fade in/out otomatis untuk elemen <audio> & <video>
  function fadeOutMedia(duration) {
    const medias = document.querySelectorAll("audio, video");
    const steps = 20;
    const intervalTime = duration / steps;

    medias.forEach((el) => {
      if (el.paused || el.muted) return;
      const startVol = el.volume;
      let currentStep = 0;

      const timer = setInterval(() => {
        currentStep++;
        const ratio = Math.max(0, 1 - currentStep / steps);
        el.volume = startVol * ratio;

        if (currentStep >= steps) {
          clearInterval(timer);
          el.volume = 0;
          el.pause();
        }
      }, intervalTime);
    });

    // Opsional: jika halaman punya suara Web Audio API dan mendaftarkan callback
    if (typeof window.serenityOnFadeOut === "function") {
      try {
        window.serenityOnFadeOut(duration / 1000);
      } catch (e) {
        // abaikan jika error
      }
    }
  }

  function fadeInMedia(duration) {
    const medias = document.querySelectorAll("audio, video");
    const steps = 20;
    const intervalTime = duration / steps;

    medias.forEach((el) => {
      const targetVol = parseFloat(el.dataset.targetVolume || el.volume || "1");
      if (targetVol <= 0) return;
      el.dataset.targetVolume = String(targetVol);

      if (!el.paused) {
        el.volume = 0;
        let currentStep = 0;
        const timer = setInterval(() => {
          currentStep++;
          const ratio = Math.min(1, currentStep / steps);
          el.volume = targetVol * ratio;
          if (currentStep >= steps) {
            clearInterval(timer);
            el.volume = targetVol;
          }
        }, intervalTime);
      }
    });

    if (typeof window.serenityOnFadeIn === "function") {
      try {
        window.serenityOnFadeIn(duration / 1000);
      } catch (e) {
        // abaikan jika error
      }
    }
  }

  // 3. Fungsi navigasi halus (bisa dipanggil manual lewat JS jika perlu)
  window.serenityNavigate = function (url) {
    if (!url || isLeaving) return;
    isLeaving = true;
    mountOverlay();
    overlay.classList.add("is-blocking");
    overlay.classList.remove("is-hidden");

    fadeOutMedia(FADE_DURATION);

    setTimeout(() => {
      window.location.href = url;
    }, FADE_DURATION);
  };

  // 4. Tangkap semua klik link <a> yang berpindah di tab yang sama
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[href]");
    if (!link) return;

    const rawHref = link.getAttribute("href") || "";
    const target = link.getAttribute("target");

    // Lewati jika tab baru, download, anchor #, mailto, tel, atau javascript:
    if (
      target === "_blank" ||
      link.hasAttribute("download") ||
      rawHref.startsWith("#") ||
      rawHref.startsWith("mailto:") ||
      rawHref.startsWith("tel:") ||
      rawHref.startsWith("javascript:") ||
      e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
    ) {
      return;
    }

    let destUrl;
    try {
      destUrl = new URL(link.href, window.location.href);
    } catch {
      return;
    }

    // Hanya terapkan transisi untuk link di origin yang sama
    if (destUrl.origin !== window.location.origin) return;

    e.preventDefault();
    window.serenityNavigate(destUrl.href);
  });

  // 5. Jalankan fade in saat halaman siap & saat kembali lewat tombol Back (bfcache)
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", revealPage);
  } else {
    revealPage();
  }

  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      // Reset volume media & hilangkan layar hitam jika dibuka dari cache Back
      document.querySelectorAll("audio, video").forEach((el) => {
        if (el.dataset.targetVolume) {
          el.volume = parseFloat(el.dataset.targetVolume);
        }
      });
      revealPage();
    }
  });
})();
