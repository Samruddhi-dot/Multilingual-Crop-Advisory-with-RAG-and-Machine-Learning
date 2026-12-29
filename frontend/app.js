// ===== Config =====
// Same-origin — the Express server serves both this frontend and the
// /api routes from a single Render web service.
const API_BASE = '';

const TAGLINES = {
  en: 'Your crop advisory companion',
  hi: 'आपका कृषि सलाहकार साथी',
  mr: 'तुमचा शेती सल्लागार सोबती',
};

const SIDEBAR_LABELS = {
  en: 'Ask about a crop',
  hi: 'पीक के बारे में पूछें',
  mr: 'पिकाबद्दल विचारा',
};

const PLACEHOLDERS = {
  en: "Ask a question — e.g. 'How much water does wheat need?'",
  hi: "प्रश्न पूछें — जैसे 'गेहूं को कितना पानी चाहिए?'",
  mr: "प्रश्न विचारा — उदा. 'गव्हाला किती पाणी द्यावे?'",
};

// Localized versions of the same chip questions, so switching language
// also updates the suggested prompts naturally.
const CHIP_QUESTIONS = {
  wheat: {
    en: 'When should I sow wheat and how much seed do I need?',
    hi: 'गेहूं की बुवाई कब करें और कितना बीज चाहिए?',
    mr: 'गव्हाची पेरणी कधी करावी आणि किती बियाणे लागते?',
  },
  rice: {
    en: 'What is the water management technique for rice that saves water?',
    hi: 'धान में पानी बचाने की कौन सी तकनीक है?',
    mr: 'भातासाठी पाणी वाचवणारी तंत्र कोणती आहे?',
  },
  cotton: {
    en: 'How do I control pink bollworm in cotton?',
    hi: 'कपास में गुलाबी सुंडी को कैसे नियंत्रित करें?',
    mr: 'कापसातील गुलाबी बोंडअळी कशी नियंत्रित करावी?',
  },
  sugarcane: {
    en: 'What is the fertilizer schedule for sugarcane?',
    hi: 'गन्ने के लिए खाद का कार्यक्रम क्या है?',
    mr: 'उसासाठी खताचे वेळापत्रक काय आहे?',
  },
  soybean: {
    en: 'How do I treat soybean seeds before sowing?',
    hi: 'सोयाबीन के बीज को बुवाई से पहले कैसे उपचारित करें?',
    mr: 'सोयाबीन बियाण्यावर पेरणीपूर्वी कोणती प्रक्रिया करावी?',
  },
  schemes: {
    en: 'What government schemes are available for crop insurance?',
    hi: 'फसल बीमा के लिए कौन सी सरकारी योजनाएं उपलब्ध हैं?',
    mr: 'पीक विम्यासाठी कोणत्या सरकारी योजना उपलब्ध आहेत?',
  },
};

const CHIP_KEYS = ['wheat', 'rice', 'cotton', 'sugarcane', 'soybean', 'schemes'];

let currentLang = 'en';

// ===== DOM refs =====
const messagesEl = document.getElementById('messages');
const composerEl = document.getElementById('composer');
const inputEl = document.getElementById('questionInput');
const sendBtn = document.getElementById('sendBtn');
const statusDot = document.getElementById('statusDot');
const statusText = document.getElementById('statusText');
const taglineEl = document.getElementById('tagline');
const sidebarLabelEl = document.getElementById('sidebarLabel');
const cropChipsEl = document.getElementById('cropChips');
const welcomeEl = document.getElementById('welcome');

// ===== Language switching =====
document.querySelectorAll('.lang-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.lang-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    currentLang = btn.dataset.lang;
    applyLanguageUI();
  });
});

function applyLanguageUI() {
  taglineEl.textContent = TAGLINES[currentLang];
  sidebarLabelEl.textContent = SIDEBAR_LABELS[currentLang];
  inputEl.placeholder = PLACEHOLDERS[currentLang];

  cropChipsEl.querySelectorAll('.chip').forEach((chip, i) => {
    const key = CHIP_KEYS[i];
    chip.dataset.q = CHIP_QUESTIONS[key][currentLang];
  });
}

// ===== Chip click → fills and sends =====
cropChipsEl.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip');
  if (!chip) return;
  inputEl.value = chip.dataset.q;
  handleSubmit();
});

// ===== Auto-resize textarea =====
inputEl.addEventListener('input', () => {
  inputEl.style.height = 'auto';
  inputEl.style.height = Math.min(inputEl.scrollHeight, 120) + 'px';
});

inputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    handleSubmit();
  }
});

composerEl.addEventListener('submit', (e) => {
  e.preventDefault();
  handleSubmit();
});

// ===== Health check on load =====
async function checkHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    const data = await res.json();
    if (data.status === 'ready') {
      statusDot.classList.add('ready');
      statusText.textContent = `Ready · ${data.knowledgeBaseSize} topics indexed`;
    } else {
      statusText.textContent = 'Initializing knowledge base...';
      setTimeout(checkHealth, 2000);
    }
  } catch (err) {
    statusDot.classList.add('error');
    statusText.textContent = 'Backend not reachable — is the server running?';
  }
}

checkHealth();

// ===== Message rendering =====
function appendUserMessage(text) {
  if (welcomeEl) welcomeEl.remove();
  const div = document.createElement('div');
  div.className = 'msg user';
  div.textContent = text;
  messagesEl.appendChild(div);
  scrollToBottom();
}

function appendBotMessageShell() {
  const div = document.createElement('div');
  div.className = `msg bot lang-${currentLang}`;

  const sourcesTag = document.createElement('div');
  sourcesTag.className = 'sources-tag';
  sourcesTag.style.display = 'none';

  const textSpan = document.createElement('div');
  textSpan.className = 'bot-text';
  textSpan.innerHTML = '<span class="typing-dots"><span></span><span></span><span></span></span>';

  div.appendChild(sourcesTag);
  div.appendChild(textSpan);
  messagesEl.appendChild(div);
  scrollToBottom();

  return { container: div, sourcesTag, textSpan };
}

function scrollToBottom() {
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function showError(message) {
  const div = document.createElement('div');
  div.className = 'error-msg';
  div.textContent = message;
  messagesEl.appendChild(div);
  scrollToBottom();
}

// ===== Core submit handler — streams via SSE =====
async function handleSubmit() {
  const question = inputEl.value.trim();
  if (!question) return;

  inputEl.value = '';
  inputEl.style.height = 'auto';
  sendBtn.disabled = true;

  appendUserMessage(question);
  const { sourcesTag, textSpan } = appendBotMessageShell();

  let fullText = '';
  let firstToken = true;

  try {
    const response = await fetch(`${API_BASE}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, language: currentLang }),
    });

    if (!response.ok || !response.body) {
      throw new Error(`Server responded with ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let currentEvent = null;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (line.startsWith('event:')) {
          currentEvent = line.replace('event:', '').trim();
        } else if (line.startsWith('data:')) {
          const raw = line.replace('data:', '').trim();
          if (!raw) continue;

          if (currentEvent === 'sources') {
            const sources = JSON.parse(raw);
            sourcesTag.style.display = 'flex';
            sourcesTag.innerHTML = sources
              .map((s) => `<span class="source-pill">${escapeHtml(s.crop)} · ${escapeHtml(s.topic)}</span>`)
              .join('');
          } else if (currentEvent === 'token') {
            const { text } = JSON.parse(raw);
            if (firstToken) {
              textSpan.innerHTML = '';
              firstToken = false;
            }
            fullText += text;
            textSpan.textContent = fullText;
            scrollToBottom();
          } else if (currentEvent === 'error') {
            const { error } = JSON.parse(raw);
            throw new Error(error);
          }
        }
      }
    }

    if (firstToken) {
      // No tokens ever arrived
      textSpan.textContent = 'No response received. Please try again.';
    }
  } catch (err) {
    console.error(err);
    textSpan.parentElement.remove();
    showError(
      currentLang === 'hi'
        ? 'त्रुटि: सर्वर से जवाब नहीं मिला। कृपया फिर से कोशिश करें।'
        : currentLang === 'mr'
        ? 'त्रुटी: सर्व्हरकडून प्रतिसाद मिळाला नाही. कृपया पुन्हा प्रयत्न करा.'
        : `Error: ${err.message}. Please make sure the backend server is running.`
    );
  } finally {
    sendBtn.disabled = false;
  }
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// Initialize UI text on load
applyLanguageUI();
