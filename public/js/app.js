// ==========================================
// GLOBALS & INITIALIZATION
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
  fetchGallery();
  initPanorama();
  checkAuthStatus();
});

// ==========================================
// MOBILE MENU TOGGLE
// ==========================================
function toggleMobileMenu() {
  const menu = document.getElementById('mobile-menu');
  const icon = document.getElementById('menu-icon');
  menu.classList.toggle('hidden');
  
  if (menu.classList.contains('hidden')) {
    icon.className = 'fa-solid fa-bars';
  } else {
    icon.className = 'fa-solid fa-xmark';
  }
}

// ==========================================
// ACADEMIC PROGRAMS TAB SWITCHING
// ==========================================
function switchProgramTab(programId) {
  // Hide all contents
  const contents = document.querySelectorAll('.program-content');
  contents.forEach(c => c.classList.add('hidden'));

  // Reset all buttons
  const buttons = document.querySelectorAll('.program-tab-btn');
  buttons.forEach(b => {
    b.className = 'program-tab-btn px-6 py-2.5 rounded-full font-fredoka font-semibold text-sm border-2 border-transparent transition-all shadow-md bg-gray-100 text-gray-600 hover:bg-gray-200';
  });

  // Show selected content
  document.getElementById(`content-${programId}`).classList.remove('hidden');

  // Activate selected button
  const activeBtn = document.getElementById(`tab-${programId}`);
  activeBtn.className = 'program-tab-btn px-6 py-2.5 rounded-full font-fredoka font-semibold text-sm border-2 border-transparent transition-all shadow-md bg-kidzeePurple text-white';
}

function selectProgram(programId) {
  switchProgramTab(programId);
}

// ==========================================
// INTERACTIVE 360 PANORAMA SIMULATION
// ==========================================
async function initPanorama() {
  const canvas = document.getElementById('panoCanvas');
  const container = document.getElementById('panorama-container');
  const overlay = document.getElementById('panoOverlay');
  
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const img = new Image();

  // Load custom active panorama from database, falling back to default illustration
  try {
    const res = await fetch('/api/panorama');
    const result = await res.json();
    if (result.success && result.data) {
      img.src = result.data.imageUrl;
      const activeContainer = document.getElementById('activePanoContainer');
      if (activeContainer) activeContainer.classList.remove('hidden');
    } else {
      img.src = '/images/classroom.png';
      const activeContainer = document.getElementById('activePanoContainer');
      if (activeContainer) activeContainer.classList.add('hidden');
    }
  } catch (err) {
    console.error('Failed to load active panorama:', err);
    img.src = '/images/classroom.png';
  }

  let isDragging = false;
  let startX = 0;
  let offset = 0;
  let targetOffset = 0;

  // Resize canvas to match the container layout
  function resizeCanvas() {
    canvas.width = container.clientWidth;
    canvas.height = container.clientHeight;
    draw();
  }

  window.addEventListener('resize', resizeCanvas);

  img.onload = () => {
    resizeCanvas();
    // Start automated slow drift rotation until first user interaction
    let drift = setInterval(() => {
      if (!isDragging) {
        targetOffset += 0.5;
        draw();
      }
    }, 30);

    container.addEventListener('mousedown', (e) => {
      clearInterval(drift);
      overlay.style.opacity = '0';
      isDragging = true;
      startX = e.clientX;
    });

    window.addEventListener('mouseup', () => {
      isDragging = false;
    });

    window.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - startX;
      targetOffset += dx * 1.5; // Rotate factor sensitivity
      startX = e.clientX;
      draw();
    });

    // Mobile touch events
    container.addEventListener('touchstart', (e) => {
      clearInterval(drift);
      overlay.style.opacity = '0';
      isDragging = true;
      startX = e.touches[0].clientX;
    });

    window.addEventListener('touchend', () => {
      isDragging = false;
    });

    window.addEventListener('touchmove', (e) => {
      if (!isDragging) return;
      const dx = e.touches[0].clientX - startX;
      targetOffset += dx * 1.5;
      startX = e.touches[0].clientX;
      draw();
    });
  };

  // Render Loop
  function draw() {
    if (!img.complete) return;

    // Linear interpolation for smooth dragging transitions
    offset += (targetOffset - offset) * 0.15;

    const canvasWidth = canvas.width;
    const canvasHeight = canvas.height;

    // Compute dimensions keeping original aspect ratio
    const imgAspect = img.width / img.height;
    const drawHeight = canvasHeight;
    const drawWidth = drawHeight * imgAspect;

    ctx.clearRect(0, 0, canvasWidth, canvasHeight);

    // Keep offset positive/wrapped
    let xOffset = offset % drawWidth;
    if (xOffset < 0) {
      xOffset += drawWidth;
    }

    // Infinite wrapping logic
    ctx.drawImage(img, xOffset - drawWidth, 0, drawWidth, drawHeight);
    ctx.drawImage(img, xOffset, 0, drawWidth, drawHeight);
    
    // Request animation frame for performance if active drag
    if (isDragging || Math.abs(targetOffset - offset) > 0.1) {
      requestAnimationFrame(draw);
    }
  }
}

// ==========================================
// ADMISSIONS INQUIRY FORM SUBMISSION
// ==========================================
async function handleInquirySubmit(event) {
  event.preventDefault();
  
  const parentName = document.getElementById('parentName').value;
  const parentPhone = document.getElementById('parentPhone').value;
  const desiredProgram = document.getElementById('desiredProgram').value;
  const parentEmail = document.getElementById('parentEmail').value;
  const parentMessage = document.getElementById('parentMessage').value;

  const submitBtn = event.target.querySelector('button[type="submit"]');
  const originalBtnText = submitBtn.innerHTML;

  try {
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Submitting...`;

    const res = await fetch('/api/inquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        parentName,
        parentPhone,
        desiredProgram,
        parentEmail,
        parentMessage,
      }),
    });

    const result = await res.json();

    if (res.ok && result.success) {
      console.log('Admissions inquiry processed:', result.data);
      // Show success modal overlay
      document.getElementById('formSuccess').classList.remove('hidden');
    } else {
      alert(result.message || 'Failed to submit inquiry. Please try again.');
    }
  } catch (error) {
    console.error('Inquiry Submission Error:', error);
    alert('Server network error. Please try again later.');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = originalBtnText;
  }
}

function resetInquiryForm() {
  document.getElementById('inquiryForm').reset();
  document.getElementById('formSuccess').classList.add('hidden');
}

// ==========================================
// PUBLIC GALLERY RETRIEVAL
// ==========================================
async function fetchGallery() {
  const grid = document.getElementById('galleryGrid');
  const adminList = document.getElementById('adminPhotoList');
  try {
    const res = await fetch('/api/gallery');
    const result = await res.json();

    if (result.success && result.data.length > 0) {
      // 1. Render Public Homepage Grid
      grid.innerHTML = result.data.map(item => `
        <div class="bg-gray-50 rounded-3xl overflow-hidden border border-gray-100 shadow-xl group hover:shadow-2xl transition-all duration-300">
          <div class="relative h-64 overflow-hidden bg-gray-200">
            <img src="${item.imageUrl}" alt="${item.caption}" 
              class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
            <div class="absolute bottom-3 left-3 bg-kidzeePurple/90 text-white text-[10px] font-bold px-2 py-1 rounded-full flex items-center gap-1 shadow">
              <i class="fa-solid fa-calendar"></i>
              ${new Date(item.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
            </div>
          </div>
          <div class="p-5">
            <p class="text-sm font-semibold text-gray-700 leading-relaxed">${item.caption}</p>
          </div>
        </div>
      `).join('');

      // 2. Render Admin Dashboard delete list
      if (adminList) {
        adminList.innerHTML = result.data.map(item => `
          <div class="flex items-center gap-3 bg-gray-50 p-2.5 rounded-xl border border-gray-100">
            <img src="${item.imageUrl}" alt="${item.caption}" class="w-12 h-12 object-cover rounded-lg shrink-0 border border-gray-200">
            <div class="flex-grow min-w-0 text-left">
              <p class="text-xs font-bold text-gray-800 truncate">${item.caption}</p>
              <p class="text-[9px] text-gray-400">${new Date(item.uploadedAt).toLocaleDateString('en-IN')}</p>
            </div>
            <button onclick="deleteGalleryPhoto('${item._id}')" class="text-red-500 hover:text-red-700 p-2 shrink-0 hover:bg-red-50 rounded-lg transition" title="Delete Photo">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        `).join('');
      }
    } else {
      grid.innerHTML = `
        <div class="col-span-full py-16 text-center text-gray-400 bg-gray-50 border border-gray-100 rounded-3xl">
          <i class="fa-solid fa-images text-4xl text-gray-300 mb-3"></i>
          <p class="text-sm font-semibold">No pictures uploaded yet.</p>
          <p class="text-xs text-gray-500 mt-1">Director will upload beautiful campus moments soon!</p>
        </div>
      `;
      if (adminList) {
        adminList.innerHTML = `<p class="text-xs text-gray-400 text-center py-4">No photos uploaded yet.</p>`;
      }
    }
  } catch (error) {
    console.error('Failed to fetch gallery items:', error);
    grid.innerHTML = `
      <div class="col-span-full py-16 text-center text-red-400 bg-red-50 border border-red-100 rounded-3xl">
        <i class="fa-solid fa-triangle-exclamation text-4xl mb-3"></i>
        <p class="text-sm font-bold">Failed to load school gallery.</p>
        <p class="text-xs mt-1 text-red-500/80">Please check your connection and refresh the page.</p>
      </div>
    `;
    if (adminList) {
      adminList.innerHTML = `<p class="text-xs text-red-500 text-center py-4">Failed to load photos.</p>`;
    }
  }
}

// ==========================================
// ADMIN AUTHENTICATION MANAGEMENT
// ==========================================
function toggleAdminModal(show) {
  const modal = document.getElementById('adminModal');
  if (show) {
    modal.classList.remove('invisible', 'opacity-0');
    checkAuthStatus();
  } else {
    modal.classList.add('invisible', 'opacity-0');
    // Clear login errors on close
    document.getElementById('loginError').classList.add('hidden');
    clearUploadForm();
  }
}

function checkAuthStatus() {
  const token = localStorage.getItem('kidzeeToken');
  const loginForm = document.getElementById('adminLoginForm');
  const dashboard = document.getElementById('adminDashboard');

  if (token) {
    loginForm.classList.add('hidden');
    dashboard.classList.remove('hidden');
    fetchGallery(); // Trigger admin list loading
  } else {
    loginForm.classList.remove('hidden');
    dashboard.classList.add('hidden');
  }
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const email = document.getElementById('adminEmail').value;
  const password = document.getElementById('adminPassword').value;
  const errorAlert = document.getElementById('loginError');
  const errorText = document.getElementById('loginErrorText');

  errorAlert.classList.add('hidden');

  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (res.ok && data.success) {
      localStorage.setItem('kidzeeToken', data.token);
      checkAuthStatus();
    } else {
      errorText.innerText = data.message || 'Authentication failed.';
      errorAlert.classList.remove('hidden');
    }
  } catch (err) {
    console.error('Login request error:', err);
    errorText.innerText = 'Server down or network error.';
    errorAlert.classList.remove('hidden');
  }
}

function handleAdminLogout() {
  localStorage.removeItem('kidzeeToken');
  checkAuthStatus();
}

// ==========================================
// FILE UPLOAD & PREVIEW LOGIC
// ==========================================
function previewImage(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('uploadPrompt').classList.add('hidden');
    const container = document.getElementById('uploadPreviewContainer');
    const img = document.getElementById('uploadPreviewImg');
    
    img.src = e.target.result;
    container.classList.remove('hidden');
  };
  reader.readAsDataURL(file);
}

function clearImagePreview(event) {
  if (event) {
    event.stopPropagation();
    event.preventDefault();
  }
  document.getElementById('uploadFile').value = '';
  document.getElementById('uploadPreviewContainer').classList.add('hidden');
  document.getElementById('uploadPrompt').classList.remove('hidden');
}

function clearUploadForm() {
  document.getElementById('uploadForm').reset();
  clearImagePreview();
  const alert = document.getElementById('uploadAlert');
  alert.className = 'hidden';
}

async function handleGalleryUpload(event) {
  event.preventDefault();
  
  const token = localStorage.getItem('kidzeeToken');
  if (!token) {
    handleAdminLogout();
    return;
  }

  const fileInput = document.getElementById('uploadFile');
  const captionInput = document.getElementById('uploadCaption');
  const uploadBtn = document.getElementById('uploadBtn');
  const alert = document.getElementById('uploadAlert');

  if (!fileInput.files[0]) {
    showAlert('Please select an image to upload.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('image', fileInput.files[0]);
  formData.append('caption', captionInput.value);

  // Disable button while processing
  uploadBtn.disabled = true;
  uploadBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Uploading...`;

  try {
    const res = await fetch('/api/gallery/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const result = await res.json();

    if (res.ok && result.success) {
      showAlert('Photo uploaded and email notification dispatched!', 'success');
      clearUploadForm();
      // Instantly refresh gallery grid on the SPA page
      fetchGallery();
    } else {
      // If unauthorized, logout
      if (res.status === 401 || res.status === 403) {
        showAlert('Session expired. Logging out...', 'error');
        setTimeout(() => handleAdminLogout(), 1500);
      } else {
        showAlert(result.message || 'Failed to upload image.', 'error');
      }
    }
  } catch (error) {
    console.error('Upload Error:', error);
    showAlert('Server down or network error.', 'error');
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = `Upload Instantly <i class="fa-solid fa-upload"></i>`;
  }
}

function showAlert(message, type) {
  const alert = document.getElementById('uploadAlert');
  alert.innerText = message;
  alert.classList.remove('hidden');
  
  if (type === 'success') {
    alert.className = 'text-xs p-2.5 rounded-lg flex items-center gap-1.5 bg-green-50 text-green-600 border border-green-200';
  } else {
    alert.className = 'text-xs p-2.5 rounded-lg flex items-center gap-1.5 bg-red-50 text-red-500 border border-red-200';
  }
}

// ==========================================
// SECURE PHOTO DELETION ACTION
// ==========================================
async function deleteGalleryPhoto(photoId) {
  const token = localStorage.getItem('kidzeeToken');
  if (!token) {
    handleAdminLogout();
    return;
  }

  if (!confirm('Are you sure you want to delete this photo permanently?')) {
    return;
  }

  try {
    const res = await fetch(`/api/gallery/${photoId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const result = await res.json();

    if (res.ok && result.success) {
      showAlert('Photo deleted successfully!', 'success');
      fetchGallery(); // Refreshes both home and admin lists
    } else {
      if (res.status === 401 || res.status === 403) {
        showAlert('Session expired. Logging out...', 'error');
        setTimeout(() => handleAdminLogout(), 1500);
      } else {
        showAlert(result.message || 'Failed to delete photo.', 'error');
      }
    }
  } catch (error) {
    console.error('Deletion Error:', error);
    showAlert('Server down or network error.', 'error');
  }
}

// ==========================================
// SECURE PANORAMA MANAGEMENT ACTIONS
// ==========================================
async function handlePanoramaUpload(event) {
  event.preventDefault();

  const token = localStorage.getItem('kidzeeToken');
  if (!token) {
    handleAdminLogout();
    return;
  }

  const fileInput = document.getElementById('panoFile');
  const uploadBtn = document.getElementById('panoBtn');
  const alertEl = document.getElementById('panoAlert');

  if (!fileInput.files[0]) {
    showPanoAlert('Please select an image file first.', 'error');
    return;
  }

  const formData = new FormData();
  formData.append('image', fileInput.files[0]);

  uploadBtn.disabled = true;
  uploadBtn.innerHTML = `<i class="fa-solid fa-spinner animate-spin"></i> Uploading...`;

  try {
    const res = await fetch('/api/panorama/upload', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });

    const result = await res.json();

    if (res.ok && result.success) {
      showPanoAlert('360° scroll panorama updated successfully!', 'success');
      fileInput.value = '';
      initPanorama(); // Reloads canvas with the new image
    } else {
      if (res.status === 401 || res.status === 403) {
        showPanoAlert('Session expired. Logging out...', 'error');
        setTimeout(() => handleAdminLogout(), 1500);
      } else {
        showPanoAlert(result.message || 'Failed to upload panorama.', 'error');
      }
    }
  } catch (error) {
    console.error('Panorama Upload Error:', error);
    showPanoAlert('Server down or network error.', 'error');
  } finally {
    uploadBtn.disabled = false;
    uploadBtn.innerHTML = `<i class="fa-solid fa-cloud-arrow-up"></i> Upload`;
  }
}

async function handlePanoramaDelete() {
  const token = localStorage.getItem('kidzeeToken');
  if (!token) {
    handleAdminLogout();
    return;
  }

  if (!confirm('Are you sure you want to delete the custom panorama and reset to default?')) {
    return;
  }

  try {
    const res = await fetch('/api/panorama', {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });

    const result = await res.json();

    if (res.ok && result.success) {
      showPanoAlert('Reset back to default illustration.', 'success');
      initPanorama(); // Reloads canvas with fallback image
    } else {
      if (res.status === 401 || res.status === 403) {
        showPanoAlert('Session expired. Logging out...', 'error');
        setTimeout(() => handleAdminLogout(), 1500);
      } else {
        showPanoAlert(result.message || 'Failed to reset panorama.', 'error');
      }
    }
  } catch (error) {
    console.error('Panorama Reset Error:', error);
    showPanoAlert('Server down or network error.', 'error');
  }
}

function showPanoAlert(message, type) {
  const alertEl = document.getElementById('panoAlert');
  alertEl.innerText = message;
  alertEl.classList.remove('hidden');

  if (type === 'success') {
    alertEl.className = 'text-[10px] p-2 rounded-lg bg-green-50 text-green-600 border border-green-200';
  } else {
    alertEl.className = 'text-[10px] p-2 rounded-lg bg-red-50 text-red-500 border border-red-200';
  }
  setTimeout(() => alertEl.classList.add('hidden'), 4000);
}
