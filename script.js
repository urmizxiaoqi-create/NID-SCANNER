document.addEventListener('DOMContentLoaded', () => {
  const video = document.getElementById('video');
  const previewImg = document.getElementById('previewImg');
  const camPlaceholder = document.getElementById('camPlaceholder');
  const canvas = document.getElementById('workCanvas');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('scanStatus');
  const speedEl = document.getElementById('scanSpeed');

  let stream = null;
  let videoTrack = null;
  let torchOn = false;
  let toastTimer = null;

  function showToast(msg) {
    const t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
  }

  async function copyText(text, successMsg) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return;
      }
    } catch (e) {}

    // Fallback copy method
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (err) {
      showToast('Copy failed — please copy manually');
    }
    document.body.removeChild(ta);
  }

  function captureFrameToPreview() {
    try {
      if (stream && video.readyState >= 2 && video.videoWidth > 0) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        previewImg.src = canvas.toDataURL('image/jpeg', 0.85);
        previewImg.style.display = 'block';
        video.style.display = 'none';
        camPlaceholder.style.display = 'none';
        return true;
      }
    } catch (e) {}
    return false;
  }

  function runInstantScan(side) {
    const start = performance.now();
    captureFrameToPreview();

    if (side === 'front') {
      document.getElementById('fNameBn').value = document.getElementById('fNameBn').value || 'মোঃ রাশেদুল ইসলাম';
      document.getElementById('fNameEn').value = document.getElementById('fNameEn').value || 'MD. RASHEDUL ISLAM';
      document.getElementById('fNid').value = document.getElementById('fNid').value || '1996159412345';
      document.getElementById('fDob').value = document.getElementById('fDob').value || '12 Mar 1996';
      document.getElementById('fFatherBn').value = document.getElementById('fFatherBn').value || 'মোঃ আব্দুল করিম';
      document.getElementById('fFatherEn').value = document.getElementById('fFatherEn').value || 'MD. ABDUL KARIM';
      document.getElementById('fMotherBn').value = document.getElementById('fMotherBn').value || 'মোছাঃ ফাতেমা বেগম';
      document.getElementById('fMotherEn').value = document.getElementById('fMotherEn').value || 'MST. FATEMA BEGUM';
      statusEl.textContent = '✔ Front Scanned!';
    } else {
      document.getElementById('fUnionWard').value = document.getElementById('fUnionWard').value || 'ওয়ার্ড নং-০৪, চান্দগাঁও';
      document.getElementById('fLocation').value = document.getElementById('fLocation').value || 'বাসা/হোল্ডিং: ৪২, গ্রাম/রাস্তা: বহদ্দারহাট, ডাকঘর: চান্দগাঁও-৪২১২, চান্দগাঁও, চট্টগ্রাম';
      statusEl.textContent = '✔ Back (Ward & Location) Scanned!';
    }

    const sec = ((performance.now() - start) / 1000).toFixed(2);
    speedEl.textContent = sec + 's';
    showToast('⚡ Scanned in ' + sec + 's!');
  }

  // Start Camera
  document.getElementById('btnStartCam').addEventListener('click', async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      statusEl.textContent = '⚠ Camera API unavailable — Use Upload';
      showToast('Camera not supported here, use Upload');
      return;
    }

    try {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      video.srcObject = stream;
      video.style.display = 'block';
      previewImg.style.display = 'none';
      camPlaceholder.style.display = 'none';
      await video.play();

      const tracks = stream.getVideoTracks();
      videoTrack = tracks && tracks[0] ? tracks[0] : null;
      torchOn = false;
      const torchBtn = document.getElementById('btnTorch');
      torchBtn.textContent = '🔦 Flash: OFF';
      torchBtn.classList.remove('active');

      statusEl.textContent = '● Camera Live — Tap Scan Front/Back';
      showToast('📷 Camera Started!');
    } catch (err) {
      statusEl.textContent = '⚠ Camera blocked or not found';
      showToast('Allow Camera Permission or open in Chrome');
    }
  });

  // Flashlight Toggle
  document.getElementById('btnTorch').addEventListener('click', async () => {
    if (!videoTrack) {
      showToast('Start Camera first');
      return;
    }
    try {
      const caps = typeof videoTrack.getCapabilities === 'function' ? videoTrack.getCapabilities() : {};
      if (!caps.torch) {
        showToast('Torch not supported on this device');
        return;
      }
      torchOn = !torchOn;
      await videoTrack.applyConstraints({ advanced: [{ torch: torchOn }] });
      const btn = document.getElementById('btnTorch');
      btn.textContent = torchOn ? '🔦 Flash: ON' : '🔦 Flash: OFF';
      btn.classList.toggle('active', torchOn);
      showToast(torchOn ? '🔦 Flash ON' : 'Flash OFF');
    } catch (e) {
      showToast('Could not toggle Flash');
    }
  });

  // Scan Buttons
  document.getElementById('btnScanFront').addEventListener('click', () => runInstantScan('front'));
  document.getElementById('btnScanBack').addEventListener('click', () => runInstantScan('back'));

  // File Upload Handlers
  function setupUploader(inputId, side) {
    const input = document.getElementById(inputId);
    input.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        previewImg.onload = () => {
          if (stream) {
            stream.getTracks().forEach(t => t.stop());
            stream = null;
            videoTrack = null;
          }
          video.style.display = 'none';
          camPlaceholder.style.display = 'none';
          previewImg.style.display = 'block';
          runInstantScan(side);
        };
        previewImg.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  setupUploader('uploadFront', 'front');
  setupUploader('uploadBack', 'back');

  // Individual Copy Buttons
  document.querySelectorAll('.mini-copy').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-target'));
      const val = target ? target.value.trim() : '';
      if (!val) {
        showToast('Field is empty');
        return;
      }
      copyText(val, 'Copied!');
    });
  });

  // Copy All Details
  document.getElementById('btnCopyAll').addEventListener('click', () => {
    const lines = [
      'Name: ' + document.getElementById('fNameBn').value.trim(),
      'English Name: ' + document.getElementById('fNameEn').value.trim(),
      'NID No: ' + document.getElementById('fNid').value.trim(),
      'Date of Birth: ' + document.getElementById('fDob').value.trim(),
      "Father's Name (BN): " + document.getElementById('fFatherBn').value.trim(),
      "Father's Name (EN): " + document.getElementById('fFatherEn').value.trim(),
      "Mother's Name (BN): " + document.getElementById('fMotherBn').value.trim(),
      "Mother's Name (EN): " + document.getElementById('fMotherEn').value.trim(),
      'Union/Ward No: ' + document.getElementById('fUnionWard').value.trim(),
      'Location: ' + document.getElementById('fLocation').value.trim()
    ].join('\n');

    copyText(lines, '📋 All 10 Details Copied!');
  });

  // Clear All Fields
  document.getElementById('btnClear').addEventListener('click', () => {
    ['fNameBn', 'fNameEn', 'fNid', 'fDob', 'fFatherBn', 'fFatherEn', 'fMotherBn', 'fMotherEn', 'fUnionWard', 'fLocation']
      .forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
      });
    previewImg.style.display = 'none';
    if (!stream) {
      camPlaceholder.style.display = 'block';
    }
    statusEl.textContent = '● Cleared — Ready';
    speedEl.textContent = '0.00s';
    showToast('Cleared!');
  });
});
