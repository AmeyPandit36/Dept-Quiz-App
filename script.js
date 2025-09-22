/* -------------------- Utilities & Persistence -------------------- */
const storage = {
  read(key){ const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; },
  write(key, val){ localStorage.setItem(key, JSON.stringify(val)); }
};

const DB = {
  users: storage.read('qa_users') || [],
  subjects: storage.read('qa_subjects') || [],
  scores: storage.read('qa_scores') || []
};
function persist(){ storage.write('qa_users',DB.users); storage.write('qa_subjects',DB.subjects); storage.write('qa_scores',DB.scores); }

function uid(prefix='id'){ return prefix + '_' + Math.random().toString(36).slice(2, 11); }
function genCode(){ return Math.random().toString(36).slice(2, 8).toUpperCase(); }

/* -------------------- Page navigation -------------------- */
const pages = {
  landing: document.getElementById('landing'),
  teacherAuth: document.getElementById('teacherAuth'),
  studentAuth: document.getElementById('studentAuth'),
  adminAuth: document.getElementById('adminAuth'), // <-- Added
  teacherDash: document.getElementById('teacherDash'),
  studentDash: document.getElementById('studentDash'),
  adminDash: document.getElementById('adminDash'),   // <-- Added
  overlay: document.getElementById('overlay')
};

function showPage(pageEl){
  Object.values(pages).forEach(p => p.classList ? p.classList.remove('active') : p.style.display='none');
  if(pageEl && pageEl.classList) {
    pageEl.classList.add('active');
  }
}

/* -------------------- Auth helpers -------------------- */
let currentUser = storage.read('qa_currentUser') || null;

function setCurrentUser(user){
  currentUser = user;
  storage.write('qa_currentUser', currentUser);
  updateHeaderBadge();
}
function logout(){
  currentUser = null;
  storage.write('qa_currentUser', null);
  updateHeaderBadge();
  showPage(pages.landing);
}

const userBadge = document.getElementById('userBadge');
function updateHeaderBadge(){
  userBadge.innerHTML = '';
  if(currentUser){
    const span = document.createElement('span');
    span.className = 'muted';
    span.innerText = `${currentUser.name || currentUser.email} (${currentUser.role})`;
    userBadge.appendChild(span);
  }
}

/* -------------------- Form & Auth Flow -------------------- */
document.getElementById('openTeacher').addEventListener('click', ()=> showPage(pages.teacherAuth));
document.getElementById('openStudent').addEventListener('click', ()=> showPage(pages.studentAuth));
document.getElementById('openAdmin').addEventListener('click', () => showPage(pages.adminAuth)); // <-- Added
document.getElementById('t-back').addEventListener('click', ()=> showPage(pages.landing));
document.getElementById('s-back').addEventListener('click', ()=> showPage(pages.landing));
document.getElementById('admin-back').addEventListener('click', () => showPage(pages.landing)); // <-- Added

document.getElementById('t-switch-register').addEventListener('click', ()=> document.getElementById('teacherRegisterCard').style.display='block');
document.getElementById('t-to-login').addEventListener('click', ()=> document.getElementById('teacherRegisterCard').style.display='none');
document.getElementById('s-switch-register').addEventListener('click', ()=> document.getElementById('studentRegisterCard').style.display='block');
document.getElementById('s-to-login').addEventListener('click', ()=> document.getElementById('studentRegisterCard').style.display='none');

function forgotPasswordFlow(){
  const email = prompt('Enter your registered email:');
  if(!email) return;
  const user = DB.users.find(u=>u.email===email);
  if(!user) return alert('No account found with this email.');
  const otp = Math.floor(1000 + Math.random()*9000).toString();
  alert('Simulated OTP (for demo): ' + otp);
  const entered = prompt('Enter the OTP sent to your email:');
  if(entered === otp){
    const newPass = prompt('Enter new password (min 6 chars):');
    if(newPass && newPass.length>=6){
      user.password = newPass;
      persist();
      return alert('Password updated successfully. You can now login.');
    } else return alert('Password not updated (invalid).');
  } else alert('Incorrect OTP or cancelled.');
}
document.getElementById('t-forgot').addEventListener('click', forgotPasswordFlow);
document.getElementById('s-forgot').addEventListener('click', forgotPasswordFlow);

document.getElementById('teacherRegisterForm').addEventListener('submit', function(e){
  e.preventDefault();
  const name = document.getElementById('t-name').value.trim();
  const dept = document.getElementById('t-dept').value.trim();
  const email = document.getElementById('t-email').value.trim().toLowerCase();
  const phone = document.getElementById('t-phone').value.trim();
  const password = document.getElementById('t-password').value;
  if(!name||!dept||!email||!phone||!password) return alert('Please fill all required fields.');
  if(DB.users.some(u=>u.email===email)) return alert('An account with this email already exists.');
  const user = {id:uid('u'), role:'teacher', name, dept, email, phone, password};
  DB.users.push(user); persist();
  alert('Teacher registered successfully. Please login.');
  this.reset();
  document.getElementById('teacherRegisterCard').style.display='none';
});

document.getElementById('studentRegisterForm').addEventListener('submit', function(e){
  e.preventDefault();
  const name = document.getElementById('s-name').value.trim();
  const roll = document.getElementById('s-roll').value.trim();
  const cls = document.getElementById('s-class').value.trim();
  const dept = document.getElementById('s-dept').value.trim();
  const email = document.getElementById('s-email').value.trim().toLowerCase();
  const password = document.getElementById('s-password').value;
  const year = document.getElementById('s-year').value;
  if(!name||!roll||!cls||!dept||!email||!password||!year) return alert('Please fill all required fields.');
  if(DB.users.some(u=>u.email===email)) return alert('An account with this email already exists.');
  const user = {id:uid('u'), role:'student', name, roll, class:cls, dept, email, password, year, joinedSubjects:[]};
  DB.users.push(user); persist();
  alert('Student registered successfully. Please login.');
  this.reset();
  document.getElementById('studentRegisterCard').style.display='none';
});

document.getElementById('teacherLoginForm').addEventListener('submit', function(e){
  e.preventDefault();
  const email = document.getElementById('t-login-email').value.trim().toLowerCase();
  const pass = document.getElementById('t-login-password').value;
  const user = DB.users.find(u=>u.email===email && u.password===pass && u.role==='teacher');
  if(!user) return alert('Invalid credentials or not a teacher account.');
  setCurrentUser(user);
  openTeacherDashboard();
});

document.getElementById('studentLoginForm').addEventListener('submit', function(e){
  e.preventDefault();
  const email = document.getElementById('s-login-email').value.trim().toLowerCase();
  const pass = document.getElementById('s-login-password').value;
  const user = DB.users.find(u=>u.email===email && u.password===pass && u.role==='student');
  if(!user) return alert('Invalid credentials or not a student account.');
  setCurrentUser(user);
  openStudentDashboard();
});

// NEW ADMIN LOGIN FORM LISTENER
document.getElementById('adminLoginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const email = document.getElementById('admin-login-email').value.trim().toLowerCase();
    const pass = document.getElementById('admin-login-password').value;
    const user = DB.users.find(u => u.email === email && u.password === pass && u.role === 'admin');

    if (!user) return alert('Invalid credentials or not an admin account.');
    
    setCurrentUser(user);
    openAdminDashboard();
});


document.getElementById('logoutTeacher').addEventListener('click', logout);
document.getElementById('logoutStudent').addEventListener('click', logout);
document.getElementById('logoutAdmin').addEventListener('click', logout); // <-- Added


/* -------------------- Admin Dashboard Logic (NEW SECTION) -------------------- */
function openAdminDashboard() {
    if (!currentUser || currentUser.role !== 'admin') return alert('Not authorized');
    document.getElementById('adminNameDisplay').innerText = currentUser.name;
    renderUserTables();
    showPage(pages.adminDash);
}

function renderUserTables() {
    const teachersBody = document.getElementById('teachersTableBody');
    const studentsBody = document.getElementById('studentsTableBody');
    teachersBody.innerHTML = '';
    studentsBody.innerHTML = '';

    DB.users.forEach(user => {
        if (user.role === 'admin') return; // Don't show other admins

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td style="padding:8px">${escapeHtml(user.name)}</td>
            <td style="padding:8px">${escapeHtml(user.email)}</td>
            <td style="padding:8px">
                <button class="btn-sm ghost" data-action="delete" data-id="${user.id}">Delete</button>
            </td>
        `;

        if (user.role === 'teacher') {
            teachersBody.appendChild(tr);
        } else if (user.role === 'student') {
            studentsBody.appendChild(tr);
        }
    });
}

// Add User Form Listener
document.getElementById('addUserForm').addEventListener('submit', function(e) {
    e.preventDefault();
    const name = document.getElementById('add-user-name').value.trim();
    const email = document.getElementById('add-user-email').value.trim().toLowerCase();
    const password = document.getElementById('add-user-password').value;
    const role = document.getElementById('add-user-role').value;

    if (!name || !email || !password) return alert('Please fill all fields.');
    if (DB.users.some(u => u.email === email)) return alert('A user with this email already exists.');

    const newUser = { id: uid('u'), role, name, email, password };
    if (role === 'student') newUser.joinedSubjects = [];

    DB.users.push(newUser);
    persist();
    alert(`User "${name}" created successfully as a ${role}.`);
    this.reset();
    renderUserTables(); // Refresh the tables
});

// Delete User Listener (using event delegation)
document.getElementById('adminDash').addEventListener('click', function(e) {
    const target = e.target;
    if (target.dataset.action === 'delete') {
        const userId = target.dataset.id;
        const userToDelete = DB.users.find(u => u.id === userId);
        
        if (confirm(`Are you sure you want to delete ${userToDelete.name}?`)) {
            DB.users = DB.users.filter(u => u.id !== userId);
            persist();
            renderUserTables();
        }
    }
});


/* -------------------- Teacher Dashboard Logic -------------------- */
const teacherSubjectsEl = document.getElementById('teacherSubjects');
const noSubjectsEl = document.getElementById('noSubjects');
const teacherNameDisplay = document.getElementById('teacherNameDisplay');

function openTeacherDashboard(){
  if(!currentUser || currentUser.role !== 'teacher') return alert('Not authorized');
  teacherNameDisplay.innerText = currentUser.name;
  renderTeacherSubjects();
  showPage(pages.teacherDash);
}

document.getElementById('createSubjectBtn').addEventListener('click', ()=>{
  const name = prompt("Enter new subject name:");
  if(name && name.trim()){
      const code = genCode();
      const subject = {id:uid('s'), name: name.trim(), code, teacherId:currentUser.id, modules:[]};
      DB.subjects.push(subject); persist();
      renderTeacherSubjects();
      alert(`Subject "${subject.name}" created. Code: ${code}`);
  }
});

function renderTeacherSubjects(){
  teacherSubjectsEl.innerHTML = '';
  const subs = DB.subjects.filter(s=>s.teacherId===currentUser.id);
  noSubjectsEl.style.display = subs.length === 0 ? 'block' : 'none';
  
  subs.forEach(sub=>{
    const card = document.createElement('div');
    card.className='subject-card';
    card.innerHTML = `
      <div>
        <h3>${escapeHtml(sub.name)}</h3>
        <div class="subject-meta">Code: <strong class="badge">${sub.code}</strong></div>
        <div class="muted mt8">${sub.modules.length} modules</div>
      </div>
      <div class="subject-actions">
        <button class="btn-sm btn" data-action="open" data-id="${sub.id}">Manage</button>
        <button class="btn-sm ghost" data-action="create-module" data-id="${sub.id}">+ Module</button>
        <button class="btn-sm ghost" data-action="view-scores" data-id="${sub.id}">Analytics</button>
      </div>
    `;
    teacherSubjectsEl.appendChild(card);
  });
}

teacherSubjectsEl.addEventListener('click', (ev)=>{
  const btn = ev.target.closest('button');
  if(!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const subject = DB.subjects.find(s=>s.id===id);
  if(!subject) return;

  if(action==='open') openSubjectEditor(subject);
  if(action==='create-module') {
      const modName = prompt("Enter module name for " + subject.name);
      if(modName && modName.trim()){
          const mod = {id:uid('m'), name:modName.trim(), quizzes:[]};
          subject.modules.push(mod);
          persist();
          renderTeacherSubjects();
          alert("Module created!");
      }
  }
  if(action==='view-scores') openScoresViewer(subject);
});

function openSubjectEditor(subject){
  openModal(`
    <h3>Manage: ${escapeHtml(subject.name)}</h3>
    <div id="moduleContainer"></div>
    <div style="margin-top:10px"><button id="closeSubjectEditor" class="ghost">Close</button></div>`,
    ()=>{
      renderModulesForSubject(subject, true);
      document.getElementById('closeSubjectEditor').addEventListener('click', closeModal);

      document.getElementById('moduleContainer').addEventListener('click', (e)=>{
        const el = e.target.closest('button');
        if(!el) return;
        const mid = el.dataset.mid;
        const action = el.dataset.action;
        if(action === 'create-quiz') openQuizCreator(subject, mid);
        if(action === 'view-quiz') viewQuizModal(subject, mid);
      });
    }
  );
}

function renderModulesForSubject(subject, teacherView=false){
  const container = document.getElementById('moduleContainer');
  if (!container) return;
  let html = '';
  if(!subject.modules || subject.modules.length===0) {
      html = `<div class="muted">No modules yet. Add one from the dashboard.</div>`;
  } else {
      html = '<div class="module-list">';
      subject.modules.forEach(mod=>{
        const quiz = mod.quizzes && mod.quizzes.length > 0 ? mod.quizzes[mod.quizzes.length-1] : null;
        html += `<div class="module-item">
          <div>
            <div style="font-weight:600">${escapeHtml(mod.name)}</div>
          </div>
          <div style="display:flex;gap:8px">
            ${teacherView ? `<button class="btn btn-sm" data-action="create-quiz" data-mid="${mod.id}">Create Quiz</button>` : ''}
            ${quiz ? `<button class="ghost btn-sm" data-action="${teacherView ? 'view-quiz' : 'attempt-quiz'}" data-mid="${mod.id}" data-quizid="${quiz.id}">${teacherView ? 'View Quiz' : 'Attempt Quiz'}</button>` : '<span class="muted btn-sm">No Quiz</span>'}
          </div>
        </div>`;
      });
      html += '</div>';
  }
  container.innerHTML = html;
}

function openQuizCreator(subject, moduleId){
    const module = subject.modules.find(m => m.id === moduleId);
    if (!module) return alert('Module not found!');

    let formHtml = `<form id="quizCreatorForm">`;
    for (let i = 0; i < 5; i++) {
        formHtml += `<div class="q-card">
            <label><b>Question ${i + 1}</b></label>
            <textarea name="q_text_${i}" required placeholder="Enter the question text"></textarea>
            <div style="margin-top:8px"><b>Options:</b></div>`;
        for (let j = 0; j < 4; j++) {
            formHtml += `<div class="option-group">
                <input type="radio" name="q_correct_${i}" value="${j}" required>
                <input type="text" name="q_option_${i}_${j}" placeholder="Option ${j + 1}" required>
            </div>`;
        }
        formHtml += `</div>`;
    }
    formHtml += `</form>`;

    openModal(`
        <h3>Create Quiz for ${escapeHtml(module.name)}</h3>
        ${formHtml}
        <div class="form-actions">
            <button id="saveQuizBtn" class="btn">Save Quiz</button>
            <button id="cancelQuizBtn" class="ghost" type="button">Cancel</button>
        </div>`,
        () => {
            document.getElementById('cancelQuizBtn').addEventListener('click', closeModal);
            document.getElementById('saveQuizBtn').addEventListener('click', () => {
                const form = document.getElementById('quizCreatorForm');
                const formData = new FormData(form);
                const questions = [];

                for (let i = 0; i < 5; i++) {
                    const text = formData.get(`q_text_${i}`);
                    const correctIndex = formData.get(`q_correct_${i}`);
                    const options = [];
                    for (let j = 0; j < 4; j++) {
                        options.push(formData.get(`q_option_${i}_${j}`));
                    }
                    if (!text || correctIndex === null || options.some(o => !o)) {
                        return alert(`Please fill out all fields for Question ${i + 1}.`);
                    }
                    questions.push({
                        id: uid('q'),
                        q: text,
                        options: options,
                        correct: parseInt(correctIndex, 10)
                    });
                }
                const quiz = { id: uid('quiz'), link: `quiz-${genCode()}`, questions, createdAt: new Date().toISOString() };
                module.quizzes = module.quizzes || [];
                module.quizzes.push(quiz);
                persist();
                alert('Quiz created successfully! Link: ' + quiz.link);
                closeModal();
            });
        }
    );
}

function viewQuizModal(subject, moduleId){
  const mod = subject.modules.find(m=>m.id===moduleId);
  if(!mod || !mod.quizzes || !mod.quizzes.length) return alert('No quiz found.');
  const q = mod.quizzes[mod.quizzes.length-1];
  let html = `<h3>Quiz: ${q.link}</h3><div class="muted">Created: ${new Date(q.createdAt).toLocaleString()}</div><div style="margin-top:10px">`;
  q.questions.forEach((qq,idx)=> {
    html += `<div class="q-card"><div style="font-weight:600">Q${idx+1}: ${escapeHtml(qq.q)}</div>`;
    qq.options.forEach((opt,o)=> {
      const mark = (o===qq.correct) ? '<span class="badge" style="background:#e6f7ee;color:var(--accent)">Correct</span>' : '';
      html += `<div style="margin:6px 0 0 12px">${escapeHtml(opt)} ${mark}</div>`;
    });
    html += `</div>`;
  });
  html += `</div><div class="form-actions"><button id="closeViewQuiz" class="ghost">Close</button></div>`;
  openModal(html, ()=> document.getElementById('closeViewQuiz').addEventListener('click', closeModal));
}

function openScoresViewer(subject){
    let html = `<h3>Analytics for ${escapeHtml(subject.name)}</h3>`;
    const quizMap = [];
    subject.modules.forEach(m => (m.quizzes || []).forEach(q => quizMap.push({ moduleName: m.name, quiz: q })));

    if (quizMap.length === 0) {
        html += `<div class="muted mt8">No quizzes created yet.</div>`;
    } else {
        quizMap.forEach(qm => {
            const scs = DB.scores.filter(s => s.quizId === qm.quiz.id);
            const totalAttempts = scs.length;
            const avgScore = totalAttempts > 0 ? (scs.reduce((acc, s) => acc + s.score, 0) / totalAttempts).toFixed(2) : 'N/A';

            html += `<div style="margin-top:10px;border-top:1px dashed #eee;padding-top:8px">
                <div style="font-weight:700">${escapeHtml(qm.moduleName)} — ${qm.quiz.link}</div>
                <div class="muted"><b>${totalAttempts}</b> attempt(s) • Average Score: <b>${avgScore}</b></div>
                <div style="margin-top:8px">`;
            if (scs.length === 0) {
                html += `<div class="muted">No submissions yet.</div>`;
            } else {
                html += `<table style="width:100%;border-collapse:collapse;margin-top:6px"><thead><tr><th style="text-align:left;padding:6px;border-bottom:1px solid #eee">Student</th><th style="text-align:left;padding:6px;border-bottom:1px solid #eee">Score</th><th style="text-align:left;padding:6px;border-bottom:1px solid #eee">Time</th></tr></thead><tbody>`;
                scs.sort((a,b)=>b.score - a.score).forEach(s => {
                    const stu = DB.users.find(u => u.id === s.studentId);
                    html += `<tr><td style="padding:6px">${stu ? stu.name + ' (' + (stu.roll || stu.email) + ')' : 'Unknown'}</td><td style="padding:6px">${s.score}</td><td style="padding:6px">${new Date(s.submittedAt).toLocaleString()}</td></tr>`;
                });
                html += `</tbody></table>`;
            }
            html += `</div></div>`;
        });
    }
    html += `<div class="form-actions"><button id="closeScores" class="ghost">Close</button></div>`;
    openModal(html, ()=> document.getElementById('closeScores').addEventListener('click', closeModal));
}

/* -------------------- Student Dashboard Logic -------------------- */
const studentSubjectsGrid = document.getElementById('studentSubjectsGrid');
const studentNameDisplay = document.getElementById('studentNameDisplay');

function openStudentDashboard(){
  if(!currentUser || currentUser.role!=='student') return alert('Not authorized');
  studentNameDisplay.innerText = currentUser.name;
  renderStudentSubjects();
  showPage(pages.studentDash);
}

document.getElementById('joinBtn').addEventListener('click', ()=>{
  const code = document.getElementById('joinCodeInput').value.trim().toUpperCase();
  if(!code) return alert('Please enter a subject code.');
  const subject = DB.subjects.find(s=>s.code===code);
  if(!subject) return alert('Invalid subject code.');
  currentUser.joinedSubjects = currentUser.joinedSubjects || [];
  if(currentUser.joinedSubjects.includes(subject.id)) return alert('You have already joined this subject.');
  
  currentUser.joinedSubjects.push(subject.id);
  const userInDb = DB.users.find(u => u.id === currentUser.id);
  if(userInDb) userInDb.joinedSubjects = currentUser.joinedSubjects;
  persist(); setCurrentUser(currentUser);
  alert(`Successfully joined "${subject.name}"`);
  renderStudentSubjects();
});

function renderStudentSubjects(){
  studentSubjectsGrid.innerHTML = '';
  const joinedIds = currentUser.joinedSubjects || [];
  document.getElementById('noJoined').style.display = joinedIds.length === 0 ? 'block' : 'none';

  joinedIds.forEach(sid=>{
    const subject = DB.subjects.find(s=>s.id===sid);
    if(!subject) return;
    const teacher = DB.users.find(u=>u.id===subject.teacherId);
    const card = document.createElement('div');
    card.className = 'subject-card';
    card.innerHTML = `<div>
      <h3>${escapeHtml(subject.name)}</h3>
      <div class="subject-meta">Teacher: ${teacher ? teacher.name : 'Unknown'}</div>
      <div class="muted mt8">${subject.modules.length} modules</div>
    </div>
    <div class="subject-actions">
      <button class="btn-sm btn" data-action="open" data-id="${subject.id}">View Modules</button>
      <button class="btn-sm ghost" data-action="leave" data-id="${subject.id}">Leave</button>
    </div>`;
    studentSubjectsGrid.appendChild(card);
  });
}

studentSubjectsGrid.addEventListener('click', (e)=>{
  const btn = e.target.closest('button');
  if(!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  
  if(action==='open'){
      const subject = DB.subjects.find(s=>s.id===id);
      openStudentSubjectView(subject);
  }
  if(action==='leave'){
    if(!confirm('Are you sure you want to leave this subject?')) return;
    currentUser.joinedSubjects = (currentUser.joinedSubjects || []).filter(x=>x!==id);
    const userInDb = DB.users.find(u=>u.id===currentUser.id);
    if(userInDb) userInDb.joinedSubjects = currentUser.joinedSubjects;
    persist(); setCurrentUser(currentUser);
    renderStudentSubjects();
  }
});

function openStudentSubjectView(subject){
    openModal(`
        <h3>Modules in ${escapeHtml(subject.name)}</h3>
        <div id="moduleContainer"></div>
        <div class="form-actions"><button id="closeSubView" class="ghost">Close</button></div>`,
        () => {
            renderModulesForSubject(subject, false);
            document.getElementById('closeSubView').addEventListener('click', closeModal);
            document.getElementById('moduleContainer').addEventListener('click', e => {
                const button = e.target.closest('button');
                if (button && button.dataset.action === 'attempt-quiz') {
                    openQuizAttemptModal(subject.id, button.dataset.quizid);
                }
            });
        }
    );
}

let quizTimerInterval = null;
function openQuizAttemptModal(subjectId, quizId){
    const subject = DB.subjects.find(s => s.id === subjectId);
    if (!subject) return alert('Subject not found');
    let mod, quiz;
    for (const m of subject.modules) {
        const q = (m.quizzes || []).find(x => x.id === quizId);
        if (q) { mod = m; quiz = q; break; }
    }
    if (!quiz) return alert('Quiz not found');

    if (DB.scores.some(s => s.studentId === currentUser.id && s.quizId === quiz.id)) {
        return alert('You have already attempted this quiz.');
    }

    // Randomize question order
    const shuffledQuestions = [...quiz.questions].sort(() => Math.random() - 0.5);

    let html = `
        <div style="display:flex; justify-content:space-between; align-items:center;">
            <h3>Quiz: ${escapeHtml(mod.name)}</h3>
            <div id="quizTimer" class="badge" style="font-size:1.1rem; background:var(--accent); color:white;">05:00</div>
        </div>
        <form id="quizAttemptForm">`;
    shuffledQuestions.forEach((q, idx) => {
        html += `<div class="q-card">
            <div style="font-weight:700">Q${idx + 1}: ${escapeHtml(q.q)}</div>`;
        q.options.forEach((opt, o) => {
            html += `<div style="margin-top:6px"><label><input type="radio" name="${q.id}" value="${o}"> ${escapeHtml(opt)}</label></div>`;
        });
        html += `</div>`;
    });
    html += `</form>
        <div class="form-actions">
            <button id="submitQuiz" class="btn">Submit Quiz</button>
            <button id="cancelQuiz" class="ghost">Cancel</button>
        </div>`;

    openModal(html, () => {
        const submitBtn = document.getElementById('submitQuiz');
        const timerEl = document.getElementById('quizTimer');
        let timeLeft = 300; // 5 minutes

        const submitQuizAction = () => {
            clearInterval(quizTimerInterval);
            let score = 0;
            quiz.questions.forEach(q => {
                const selected = document.querySelector(`input[name="${q.id}"]:checked`);
                if (selected && parseInt(selected.value) === q.correct) {
                    score += 2;
                }
            });
            DB.scores.push({ studentId: currentUser.id, quizId: quiz.id, score, submittedAt: new Date().toISOString() });
            persist();
            closeModal();
            alert(`Quiz submitted! Your score: ${score} out of ${quiz.questions.length * 2}`);
        };
        
        quizTimerInterval = setInterval(() => {
            timeLeft--;
            const minutes = Math.floor(timeLeft / 60).toString().padStart(2, '0');
            const seconds = (timeLeft % 60).toString().padStart(2, '0');
            timerEl.textContent = `${minutes}:${seconds}`;
            if (timeLeft <= 0) {
                alert("Time's up! Your quiz will be submitted automatically.");
                submitQuizAction();
            }
        }, 1000);
        
        submitBtn.addEventListener('click', submitQuizAction);
        document.getElementById('cancelQuiz').addEventListener('click', () => {
            clearInterval(quizTimerInterval);
            closeModal();
        });
    });
}

/* -------------------- Modal utilities -------------------- */
function openModal(htmlContent, onOpen){
  const overlay = pages.overlay;
  overlay.innerHTML = `<div class="modal">${htmlContent}</div>`;
  overlay.style.display='flex';
  if(onOpen) onOpen();
  overlay.onclick = function(e){
    if(e.target === overlay) {
        if(quizTimerInterval) clearInterval(quizTimerInterval);
        closeModal();
    }
  };
}
function closeModal(){ pages.overlay.style.display='none'; pages.overlay.innerHTML=''; pages.overlay.onclick=null; }

/* -------------------- Helpers -------------------- */
function escapeHtml(s){
  if(!s && s!==0) return '';
  return String(s).replace(/[&<>"']/g, (m)=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

/* -------------------- Init -------------------- */
(function init(){
  const cu = storage.read('qa_currentUser');
  if(cu){
    const user = DB.users.find(u=>u.id===cu.id);
    if(user) setCurrentUser(user);
    else setCurrentUser(null);
  }
  
  updateHeaderBadge();
  if(currentUser){
    if(currentUser.role==='teacher') openTeacherDashboard();
    else if(currentUser.role==='student') openStudentDashboard();
    else if(currentUser.role === 'admin') openAdminDashboard(); // <-- Added
  } else {
    showPage(pages.landing);
  }
})();