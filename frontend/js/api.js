// js/api.js
const API_BASE_URL = 'http://localhost/backend';

let currentUser = null;
let allJobs = [];
let selectedRole = 'freelancer';
let currentPage = 1;
let itemsPerPage = 6;
let currentJobId = null;

// ============ API Functions ============
async function apiRequest(endpoint, method = 'GET', data = null) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json'
    };
    
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    
    const config = {
        method: method,
        headers: headers
    };
    
    if (data) {
        config.body = JSON.stringify(data);
    }
    
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
        const result = await response.json();
        
        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                showPage('login');
                loadNavbar();
            }
            throw new Error(result.error || 'Erreur serveur');
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        throw error;
    }
}

// Auth functions
async function register(userData) {
    return apiRequest('/api/register', 'POST', userData);
}

async function login(credentials) {
    return apiRequest('/api/login', 'POST', credentials);
}

// Job functions
async function getJobs() {
    return apiRequest('/api/jobs');
}

async function createJob(jobData) {
    return apiRequest('/api/jobs', 'POST', jobData);
}

async function applyToJobAPI(applicationData) {
    return apiRequest('/api/apply', 'POST', applicationData);
}

async function getMyApplications() {
    return apiRequest('/api/apply');
}

async function getRecruiterApplications() {
    return apiRequest('/api/apply/recruiter');
}

async function updateApplicationStatus(applicationId, status) {
    return apiRequest(`/api/apply/${applicationId}`, 'PUT', { status });
}

// Profile functions
async function getProfile() {
    return apiRequest('/api/profile');
}

async function updateProfile(profileData) {
    return apiRequest('/api/profile', 'PUT', profileData);
}

// ============ User Functions ============
function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    showPage('home');
    loadNavbar();
}

// ============ Navigation ============
function showPage(pageName) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    
    if (pageName === 'home') {
        document.getElementById('homePage').classList.add('active');
        loadJobs();
    } else if (pageName === 'login') {
        document.getElementById('loginPage').classList.add('active');
    } else if (pageName === 'dashboard') {
        document.getElementById('dashboardPage').classList.add('active');
        loadDashboard();
    } else if (pageName === 'postjob') {
        document.getElementById('postJobPage').classList.add('active');
    } else if (pageName === 'profile') {
        document.getElementById('profilePage').classList.add('active');
        loadProfile();
    }
    
    window.location.hash = pageName;
}

// ============ Navbar ============
function loadNavbar() {
    currentUser = getCurrentUser();
    const navbar = document.getElementById('navbar');
    
    let navHtml = `
        <div class="navbar-container">
            <div class="logo" onclick="showPage('home')">
                <div class="logo-icon">🇲🇦</div>
                <div class="logo-text">
                    <h1>Freelance Maroc</h1>
                    <span>Plateforme #1</span>
                </div>
            </div>
            <div class="nav-links">
                <a onclick="showPage('home')">Accueil</a>
    `;
    
    if (currentUser) {
        if (currentUser.user_type === 'freelancer') {
            navHtml += `<a onclick="showPage('profile')">Mon Profile</a>`;
            navHtml += `<a onclick="showPage('dashboard')">Mes candidatures</a>`;
        } else if (currentUser.user_type === 'recruiter') {
            navHtml += `<a onclick="showPage('dashboard')">Dashboard</a>`;
            navHtml += `<a onclick="showPage('postjob')">Publier</a>`;
        }
        
        navHtml += `
                <div class="user-info">
                    <span class="user-name">${escapeHtml(currentUser.full_name)}</span>
                    <span class="user-badge">${currentUser.user_type === 'freelancer' ? 'Freelance' : 'Recruteur'}</span>
                    <button class="logout-btn" onclick="logout()">Déconnexion</button>
                </div>
            </div>
        </div>
        `;
    } else {
        navHtml += `
                <a onclick="showPage('login')" class="btn btn-primary">Connexion</a>
            </div>
        </div>
        `;
    }
    
    navbar.innerHTML = navHtml;
}

// ============ Login/Register Functions ============
function showLoginForm() {
    document.getElementById('loginFormDiv').style.display = 'block';
    document.getElementById('registerFormDiv').style.display = 'none';
    document.getElementById('loginTab').className = 'btn btn-primary';
    document.getElementById('registerTab').className = 'btn btn-outline';
}

function showRegisterForm() {
    document.getElementById('loginFormDiv').style.display = 'none';
    document.getElementById('registerFormDiv').style.display = 'block';
    document.getElementById('loginTab').className = 'btn btn-outline';
    document.getElementById('registerTab').className = 'btn btn-primary';
}

function selectRole(role) {
    selectedRole = role;
    document.querySelectorAll('.role-option').forEach(opt => {
        opt.classList.remove('selected');
    });
    event.currentTarget.classList.add('selected');
}

async function handleLogin(event) {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    
    try {
        const result = await login({ email, password });
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        loadNavbar();
        showPage('home');
        loadJobs();
    } catch (error) {
        document.getElementById('loginMessage').innerHTML = `
            <div class="alert alert-error">${error.message}</div>
        `;
    }
}

async function handleRegister(event) {
    event.preventDefault();
    const name = document.getElementById('regName').value;
    const email = document.getElementById('regEmail').value;
    const password = document.getElementById('regPassword').value;
    
    try {
        const result = await register({
            full_name: name,
            email: email,
            password: password,
            user_type: selectedRole
        });
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
        loadNavbar();
        showPage('home');
        loadJobs();
    } catch (error) {
        document.getElementById('loginMessage').innerHTML = `
            <div class="alert alert-error">${error.message}</div>
        `;
    }
}

// ============ Modal Functions ============
function openMotivationModal(jobId, jobTitle) {
    currentJobId = jobId;
    document.getElementById('modalJobTitle').innerText = jobTitle;
    document.getElementById('motivationLetter').value = '';
    document.getElementById('motivationModal').style.display = 'block';
}

function closeMotivationModal() {
    document.getElementById('motivationModal').style.display = 'none';
    currentJobId = null;
}

async function submitApplication() {
    const coverLetter = document.getElementById('motivationLetter').value;
    const submitBtn = document.getElementById('submitApplicationBtn');
    
    if (!coverLetter.trim()) {
        if (!confirm('⚠️ Vous n\'avez pas écrit de lettre de motivation. Voulez-vous continuer quand même ?')) {
            return;
        }
    }
    
    const originalText = submitBtn.innerText;
    submitBtn.innerText = 'Envoi en cours...';
    submitBtn.disabled = true;
    
    try {
        await applyToJobAPI({
            job_id: currentJobId,
            cover_letter: coverLetter
        });
        alert('✅ Candidature envoyée avec succès !');
        closeMotivationModal();
        loadJobs();
    } catch (error) {
        alert('❌ Erreur: ' + error.message);
    } finally {
        submitBtn.innerText = originalText;
        submitBtn.disabled = false;
    }
}

// Close modal when clicking outside
window.onclick = function(event) {
    const modal = document.getElementById('motivationModal');
    if (event.target === modal) {
        closeMotivationModal();
    }
}

// ============ Jobs Functions ============
async function loadJobs() {
    try {
        const jobs = await getJobs();
        allJobs = jobs;
        currentPage = 1;
        displayJobs(jobs);
    } catch (error) {
        document.getElementById('jobsList').innerHTML = `
            <div class="alert alert-error">Erreur: ${error.message}</div>
        `;
    }
}

function displayJobs(jobs) {
    const container = document.getElementById('jobsList');
    const paginationDiv = document.getElementById('pagination');
    currentUser = getCurrentUser();
    
    if (!jobs || jobs.length === 0) {
        container.innerHTML = `
            <div class="card">
                <div class="card-body text-center">
                    <p>Aucune mission trouvée</p>
                </div>
            </div>
        `;
        paginationDiv.innerHTML = '';
        return;
    }
    
    // Apply sorting
    const sortBy = document.getElementById('sortFilter')?.value || 'date';
    let sortedJobs = [...jobs];
    
    if (sortBy === 'budget_asc') {
        sortedJobs.sort((a, b) => (parseFloat(a.budget_min) || 0) - (parseFloat(b.budget_min) || 0));
    } else if (sortBy === 'budget_desc') {
        sortedJobs.sort((a, b) => (parseFloat(b.budget_max) || 0) - (parseFloat(a.budget_max) || 0));
    } else {
        sortedJobs.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    
    // Pagination
    const totalPages = Math.ceil(sortedJobs.length / itemsPerPage);
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedJobs = sortedJobs.slice(start, end);
    
    // Display jobs
    container.innerHTML = paginatedJobs.map(job => {
        const hasApplied = job.has_applied;
        const applicationStatus = job.application_status;
        let buttonHtml = '';
        
        if (currentUser && currentUser.user_type === 'freelancer') {
            if (!hasApplied) {
                buttonHtml = `<button class="apply-btn" onclick="openMotivationModal(${job.id}, '${escapeHtml(job.title)}')">Postuler</button>`;
            } else {
                let statusText = applicationStatus === 'pending' ? 'En attente' : (applicationStatus === 'accepted' ? 'Accepté' : 'Refusé');
                buttonHtml = `<button class="apply-btn disabled" disabled>Déjà postulé (${statusText})</button>`;
            }
        }
        
        return `
            <div class="job-card">
                <div class="job-header">
                    <div>
                        <h3 class="job-title">${escapeHtml(job.title)}</h3>
                        <div class="job-company">${escapeHtml(job.recruiter_name)}</div>
                        <p class="job-description">${escapeHtml(job.description.substring(0, 200))}...</p>
                    </div>
                    ${buttonHtml}
                </div>
                <div class="job-meta">
                    <div class="meta-item">💻 ${escapeHtml(job.required_skills)}</div>
                    ${job.budget_min ? `<div class="meta-item">💰 ${parseFloat(job.budget_min).toLocaleString()} - ${parseFloat(job.budget_max).toLocaleString()} DH</div>` : ''}
                    ${job.location ? `<div class="meta-item">📍 ${escapeHtml(job.location)}</div>` : ''}
                    ${job.duration ? `<div class="meta-item">⏱️ ${escapeHtml(job.duration)}</div>` : ''}
                </div>
                <div class="job-footer">
                    <span>Publié le ${new Date(job.created_at).toLocaleDateString()}</span>
                </div>
            </div>
        `;
    }).join('');
    
    // Pagination controls
    if (totalPages > 1) {
        let paginationHtml = '<div class="pagination">';
        for (let i = 1; i <= totalPages; i++) {
            paginationHtml += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goToPage(${i})">${i}</button>`;
        }
        paginationHtml += '</div>';
        paginationDiv.innerHTML = paginationHtml;
    } else {
        paginationDiv.innerHTML = '';
    }
}

function goToPage(page) {
    currentPage = page;
    displayJobs(allJobs);
}

function searchJobs() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const skillFilter = document.getElementById('skillFilter').value.toLowerCase();
    const locationFilter = document.getElementById('locationFilter').value.toLowerCase();
    const budgetFilter = parseFloat(document.getElementById('budgetFilter').value);
    const typeFilter = document.getElementById('typeFilter')?.value.toLowerCase() || '';
    
    let filtered = allJobs.filter(job => {
        if (searchTerm && !job.title.toLowerCase().includes(searchTerm) && 
            !job.description.toLowerCase().includes(searchTerm) &&
            !job.required_skills.toLowerCase().includes(searchTerm)) {
            return false;
        }
        if (skillFilter && !job.required_skills.toLowerCase().includes(skillFilter)) {
            return false;
        }
        if (locationFilter && (!job.location || !job.location.toLowerCase().includes(locationFilter))) {
            return false;
        }
        if (budgetFilter && (!job.budget_min || parseFloat(job.budget_min) < budgetFilter)) {
            return false;
        }
        if (typeFilter && job.duration && !job.duration.toLowerCase().includes(typeFilter)) {
            return false;
        }
        return true;
    });
    
    currentPage = 1;
    displayJobs(filtered);
}

function filterByCategory(category) {
    document.getElementById('skillFilter').value = category;
    searchJobs();
}

function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('skillFilter').value = '';
    document.getElementById('locationFilter').value = '';
    document.getElementById('budgetFilter').value = '';
    if (document.getElementById('typeFilter')) {
        document.getElementById('typeFilter').value = '';
    }
    if (document.getElementById('sortFilter')) {
        document.getElementById('sortFilter').value = 'date';
    }
    displayJobs(allJobs);
}

// ============ Dashboard Functions ============
async function loadDashboard() {
    currentUser = getCurrentUser();
    if (!currentUser) return;
    
    const container = document.getElementById('dashboardContent');
    
    if (currentUser.user_type === 'freelancer') {
        try {
            const applications = await getMyApplications();
            
            if (applications.length === 0) {
                container.innerHTML = `
                    <div class="card">
                        <div class="card-body text-center">
                            <p>Aucune candidature</p>
                            <button class="btn btn-primary" onclick="showPage('home')">Chercher des missions</button>
                        </div>
                    </div>
                `;
                return;
            }
            
            let html = `
                <div class="applications-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Titre</th>
                                <th>Recruteur</th>
                                <th>Date</th>
                                <th>Statut</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            for (const app of applications) {
                const statusClass = app.status === 'pending' ? 'status-pending' : 
                                   (app.status === 'accepted' ? 'status-accepted' : 'status-rejected');
                const statusText = app.status === 'pending' ? 'En attente' : 
                                  (app.status === 'accepted' ? 'Accepté ✓' : 'Refusé ✗');
                
                html += `
                    <tr>
                        <td data-label="Titre">${escapeHtml(app.title)}</td>
                        <td data-label="Recruteur">${escapeHtml(app.recruiter_name)}</td>
                        <td data-label="Date">${new Date(app.applied_at).toLocaleDateString()}</td>
                        <td data-label="Statut"><span class="status-badge ${statusClass}">${statusText}</span></td>
                    </tr>
                `;
            }
            
            html += `
                        </tbody>
                    </table>
                </div>
            `;
            container.innerHTML = html;
            
        } catch (error) {
            container.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
        }
        
    } else if (currentUser.user_type === 'recruiter') {
        try {
            const applications = await getRecruiterApplications();
            
            const pendingCount = applications.filter(a => a.status === 'pending').length;
            const acceptedCount = applications.filter(a => a.status === 'accepted').length;
            const rejectedCount = applications.filter(a => a.status === 'rejected').length;
            
            let html = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value">${applications.length}</div>
                        <div class="stat-label">Total</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" style="color:#d97706;">${pendingCount}</div>
                        <div class="stat-label">En attente</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" style="color:#059669;">${acceptedCount}</div>
                        <div class="stat-label">Acceptés</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" style="color:#dc2626;">${rejectedCount}</div>
                        <div class="stat-label">Refusés</div>
                    </div>
                </div>
            `;
            
            if (applications.length === 0) {
                html += `
                    <div class="card">
                        <div class="card-body text-center">
                            <p>Aucune candidature</p>
                            <button class="btn btn-primary" onclick="showPage('postjob')">Publier une mission</button>
                        </div>
                    </div>
                `;
                container.innerHTML = html;
                return;
            }
            
            html += `
                <div class="applications-table">
                    <table>
                        <thead>
                            <tr>
                                <th>Mission</th>
                                <th>Freelance</th>
                                <th>Compétences</th>
                                <th>Expérience</th>
                                <th>Statut</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            for (const app of applications) {
                const statusClass = app.status === 'pending' ? 'status-pending' : 
                                   (app.status === 'accepted' ? 'status-accepted' : 'status-rejected');
                
                html += `
                    <tr>
                        <td data-label="Mission">${escapeHtml(app.title)}</td>
                        <td data-label="Freelance">${escapeHtml(app.freelancer_name)}</td>
                        <td data-label="Compétences">${escapeHtml(app.skills || 'N/A')}</td>
                        <td data-label="Expérience">${app.experience_years || 0} ans</td>
                        <td data-label="Statut"><span class="status-badge ${statusClass}">${app.status}</span></td>
                        <td data-label="Actions" class="action-btns">
                            ${app.status === 'pending' ? `
                                <button class="action-btn accept-btn" onclick="updateApplicationStatusAPI(${app.id}, 'accepted')">Accepter</button>
                                <button class="action-btn reject-btn" onclick="updateApplicationStatusAPI(${app.id}, 'rejected')">Refuser</button>
                            ` : (app.status === 'accepted' ? '✓ Accepté' : '✗ Refusé')}
                        </td>
                    </tr>
                `;
            }
            
            html += `
                        </tbody>
                    </table>
                </div>
            `;
            container.innerHTML = html;
            
        } catch (error) {
            container.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
        }
    }
}

// Export CSV function
async function exportApplications() {
    try {
        const applications = await getMyApplications();
        let csv = "Titre,Recruteur,Date de candidature,Statut\n";
        
        applications.forEach(app => {
            csv += `"${app.title}","${app.recruiter_name}","${new Date(app.applied_at).toLocaleDateString()}","${app.status}"\n`;
        });
        
        const blob = new Blob(["\uFEFF" + csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        link.href = url;
        link.setAttribute('download', 'mes_candidatures.csv');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        alert('✅ Export terminé !');
    } catch (error) {
        alert('❌ Erreur lors de l\'export: ' + error.message);
    }
}

async function updateApplicationStatusAPI(applicationId, status) {
    if (confirm(`Voulez-vous ${status === 'accepted' ? 'accepter' : 'refuser'} cette candidature ?`)) {
        try {
            await updateApplicationStatus(applicationId, status);
            alert(`✅ Candidature ${status === 'accepted' ? 'acceptée' : 'refusée'} !`);
            loadDashboard();
        } catch (error) {
            alert('❌ Erreur: ' + error.message);
        }
    }
}

// ============ Post Job Function ============
async function handlePostJob(event) {
    event.preventDefault();
    
    const jobData = {
        title: document.getElementById('jobTitle').value,
        description: document.getElementById('jobDescription').value,
        required_skills: document.getElementById('jobSkills').value,
        budget_min: document.getElementById('budgetMin').value || null,
        budget_max: document.getElementById('budgetMax').value || null,
        location: document.getElementById('jobLocation').value || null,
        duration: document.getElementById('jobDuration').value || null
    };
    
    try {
        await createJob(jobData);
        alert('✅ Mission publiée avec succès !');
        event.target.reset();
        showPage('home');
        loadJobs();
    } catch (error) {
        alert('❌ Erreur: ' + error.message);
    }
}

// ============ Profile Functions ============
async function loadProfile() {
    currentUser = getCurrentUser();
    if (!currentUser) return;
    
    try {
        const profile = await getProfile();
        
        document.getElementById('profileName').value = profile.full_name || '';
        document.getElementById('profileEmail').value = profile.email || '';
        document.getElementById('profileSkills').value = profile.skills || '';
        document.getElementById('profileExperience').value = profile.experience_years || 0;
        document.getElementById('profileRate').value = profile.hourly_rate || '';
        document.getElementById('profileBio').value = profile.bio || '';
        document.getElementById('profilePhone').value = profile.phone || '';
        document.getElementById('profileLocation').value = profile.location || '';
        
    } catch (error) {
        console.error('Error loading profile:', error);
        alert('❌ Erreur lors du chargement du profile');
    }
}

async function handleUpdateProfile(event) {
    event.preventDefault();
    
    const profileData = {
        full_name: document.getElementById('profileName').value,
        email: document.getElementById('profileEmail').value,
        skills: document.getElementById('profileSkills').value,
        experience_years: document.getElementById('profileExperience').value,
        hourly_rate: document.getElementById('profileRate').value,
        bio: document.getElementById('profileBio').value,
        phone: document.getElementById('profilePhone').value,
        location: document.getElementById('profileLocation').value
    };
    
    try {
        await updateProfile(profileData);
        
        // Update user in localStorage
        if (currentUser) {
            currentUser.full_name = profileData.full_name;
            localStorage.setItem('user', JSON.stringify(currentUser));
        }
        
        alert('✅ Profile mis à jour avec succès !');
        loadNavbar();
        
    } catch (error) {
        alert('❌ Erreur: ' + error.message);
    }
}

// ============ Utilities ============
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============ Initialize ============
window.addEventListener('hashchange', () => {
    const hash = window.location.hash.substring(1);
    if (['home', 'login', 'dashboard', 'postjob', 'profile'].includes(hash)) {
        showPage(hash);
    } else {
        showPage('home');
    }
});

document.addEventListener('DOMContentLoaded', () => {
    loadNavbar();
    
    const hash = window.location.hash.substring(1);
    if (hash === 'login') showPage('login');
    else if (hash === 'dashboard') showPage('dashboard');
    else if (hash === 'postjob') showPage('postjob');
    else if (hash === 'profile') showPage('profile');
    else showPage('home');
});