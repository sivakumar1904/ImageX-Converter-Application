/* ═══════════════════════════════════════
   ImageX Converter — Client-Side Logic
   ═══════════════════════════════════════ */

(function () {
  'use strict';

  // ── DOM refs ──
  const dropzone     = document.getElementById('dropzone');
  const fileInput    = document.getElementById('fileInput');
  const controls     = document.getElementById('controls');
  const formatSelect = document.getElementById('formatSelect');
  const convertBtn   = document.getElementById('convertBtn');
  const clearBtn     = document.getElementById('clearBtn');
  const previewGrid  = document.getElementById('previewGrid');
  const hamburger    = document.getElementById('hamburger');
  const navLinks     = document.getElementById('navLinks');
  const contactForm  = document.getElementById('contactForm');
  const toastContainer = document.getElementById('toastContainer');

  // ── State ──
  let uploadedFiles = []; // { file, id, objectURL, card }

  // ═════════════════════════════════════
  //  TOAST
  // ═════════════════════════════════════
  function showToast(message, type = 'info', duration = 3500) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('toast-exit');
      toast.addEventListener('animationend', () => toast.remove());
    }, duration);
  }

  // ═════════════════════════════════════
  //  UTILITIES
  // ═════════════════════════════════════
  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ═════════════════════════════════════
  //  FILE HANDLING
  // ═════════════════════════════════════
  function handleFiles(fileList) {
    const validTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/bmp', 'image/svg+xml'];
    let added = 0;

    Array.from(fileList).forEach((file) => {
      if (!validTypes.includes(file.type) && !file.type.startsWith('image/')) {
        showToast(`"${file.name}" is not a supported image format.`, 'error');
        return;
      }
      const id = uid();
      const objectURL = URL.createObjectURL(file);
      const entry = { file, id, objectURL, card: null };
      uploadedFiles.push(entry);
      entry.card = createPreviewCard(entry);
      previewGrid.appendChild(entry.card);
      added++;
    });

    if (added > 0) {
      controls.style.display = 'flex';
      showToast(`${added} image${added > 1 ? 's' : ''} added.`, 'success');
    }
  }

  // ── Drag & Drop ──
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over');
  });
  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over');
  });
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over');
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  });

  // ── Click to browse ──
  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('label')) return; // let label handle it
    fileInput.click();
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files.length) handleFiles(fileInput.files);
    fileInput.value = '';
  });

  // ═════════════════════════════════════
  //  PREVIEW CARD
  // ═════════════════════════════════════
  function createPreviewCard(entry) {
    const card = document.createElement('div');
    card.className = 'preview-card';
    card.dataset.id = entry.id;

    card.innerHTML = `
      <img src="${entry.objectURL}" alt="${entry.file.name}" />
      <div class="preview-info">
        <div class="preview-name" title="${entry.file.name}">${entry.file.name}</div>
        <div class="preview-sizes">
          <span class="size-tag"><span class="dot dot-original"></span> ${formatBytes(entry.file.size)}</span>
          <span class="size-tag converted-size" style="display:none;"><span class="dot dot-converted"></span> <span class="conv-val"></span></span>
        </div>
        <div class="progress-bar-wrap"><div class="progress-bar"></div></div>
        <div class="preview-actions">
          <button class="btn btn-sm btn-ghost remove-btn">Remove</button>
        </div>
      </div>
    `;

    card.querySelector('.remove-btn').addEventListener('click', () => removeEntry(entry.id));
    return card;
  }

  function removeEntry(id) {
    const idx = uploadedFiles.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const entry = uploadedFiles[idx];
    URL.revokeObjectURL(entry.objectURL);
    entry.card.remove();
    uploadedFiles.splice(idx, 1);
    if (uploadedFiles.length === 0) controls.style.display = 'none';
  }

  // ── Clear all ──
  clearBtn.addEventListener('click', () => {
    uploadedFiles.forEach((e) => {
      URL.revokeObjectURL(e.objectURL);
      e.card.remove();
    });
    uploadedFiles = [];
    controls.style.display = 'none';
    showToast('All images cleared.', 'info');
  });

  // ═════════════════════════════════════
  //  CONVERSION
  // ═════════════════════════════════════
  convertBtn.addEventListener('click', async () => {
    if (uploadedFiles.length === 0) {
      showToast('No images to convert.', 'error');
      return;
    }

    const mimeType = formatSelect.value;
    const ext = formatSelect.options[formatSelect.selectedIndex].dataset.ext;
    const quality = (mimeType === 'image/jpeg' || mimeType === 'image/webp') ? 0.92 : undefined;

    convertBtn.disabled = true;
    convertBtn.textContent = 'Converting…';

    for (const entry of uploadedFiles) {
      await convertImage(entry, mimeType, ext, quality);
    }

    convertBtn.disabled = false;
    convertBtn.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
      Convert Images`;
    showToast('All images converted!', 'success');
  });

  function convertImage(entry, mimeType, ext, quality) {
    return new Promise((resolve) => {
      const card = entry.card;
      const progressBar = card.querySelector('.progress-bar');
      const convertedSizeEl = card.querySelector('.converted-size');
      const convValEl = card.querySelector('.conv-val');
      const actionsEl = card.querySelector('.preview-actions');

      // Animate progress
      let progress = 0;
      const progressInterval = setInterval(() => {
        progress = Math.min(progress + Math.random() * 15, 90);
        progressBar.style.width = progress + '%';
      }, 120);

      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        canvas.toBlob(
          (blob) => {
            clearInterval(progressInterval);
            progressBar.style.width = '100%';

            if (!blob) {
              // Fallback for unsupported mime (e.g. image/bmp in some browsers)
              canvas.toBlob((fallback) => {
                finishConversion(fallback, 'png', card, convertedSizeEl, convValEl, actionsEl, entry);
                resolve();
              }, 'image/png');
              return;
            }

            finishConversion(blob, ext, card, convertedSizeEl, convValEl, actionsEl, entry);
            resolve();
          },
          mimeType,
          quality
        );
      };

      img.onerror = () => {
        clearInterval(progressInterval);
        progressBar.style.width = '0';
        showToast(`Failed to process "${entry.file.name}".`, 'error');
        resolve();
      };

      img.src = entry.objectURL;
    });
  }

  function finishConversion(blob, ext, card, convertedSizeEl, convValEl, actionsEl, entry) {
    // Show converted size
    convValEl.textContent = formatBytes(blob.size);
    convertedSizeEl.style.display = 'inline-flex';

    // Create / update download button
    let dlBtn = actionsEl.querySelector('.btn-download');
    if (dlBtn) {
      URL.revokeObjectURL(dlBtn.href);
      dlBtn.remove();
    }
    const url = URL.createObjectURL(blob);
    const baseName = entry.file.name.replace(/\.[^.]+$/, '');

    dlBtn = document.createElement('a');
    dlBtn.href = url;
    dlBtn.download = `${baseName}.${ext}`;
    dlBtn.className = 'btn btn-sm btn-download';
    dlBtn.textContent = `Download .${ext.toUpperCase()}`;
    actionsEl.prepend(dlBtn);
  }

  // ═════════════════════════════════════
  //  MOBILE NAV
  // ═════════════════════════════════════
  hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('open');
    navLinks.classList.toggle('open');
  });
  navLinks.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => {
      hamburger.classList.remove('open');
      navLinks.classList.remove('open');
    });
  });

  // ═════════════════════════════════════
  //  FAQ ACCORDION
  // ═════════════════════════════════════
  document.querySelectorAll('.faq-question').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const isOpen = item.classList.contains('open');
      // close all
      document.querySelectorAll('.faq-item.open').forEach((el) => el.classList.remove('open'));
      if (!isOpen) item.classList.add('open');
    });
  });

  // ═════════════════════════════════════
  //  CONTACT FORM
  // ═════════════════════════════════════
  contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    showToast('Message sent! We\'ll get back to you soon.', 'success');
    contactForm.reset();
  });

  // ═════════════════════════════════════
  //  SCROLL REVEAL
  // ═════════════════════════════════════
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );
  document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

  // ── Active nav link on scroll ──
  const sections = document.querySelectorAll('section[id]');
  const navAnchors = document.querySelectorAll('.nav-links a');
  window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach((sec) => {
      const top = sec.offsetTop - 100;
      if (scrollY >= top) current = sec.getAttribute('id');
    });
    navAnchors.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + current);
    });
  });
})();
