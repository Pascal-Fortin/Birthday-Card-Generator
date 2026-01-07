const generateBtn = document.getElementById('generateBtn');
const cardSection = document.getElementById('cardSection');
const messageEl = document.getElementById('message');
const copyBtn = document.getElementById('copyBtn');
const newCardBtn = document.getElementById('newCardBtn');

const signInBtn = document.getElementById('signInBtn');
const signOutBtn = document.getElementById('signOutBtn');

const nameInput = document.getElementById('name');
const ageInput = document.getElementById('age');
const hobbyInput = document.getElementById('hobby');

generateBtn.addEventListener('click', generateMessage);
copyBtn.addEventListener('click', copyMessage);
newCardBtn.addEventListener('click', resetForm);
signInBtn.addEventListener('click', handleSignIn);
signOutBtn.addEventListener('click', handleSignOut);

async function generateMessage() {
    const name = nameInput.value.trim();
    const age = ageInput.value;
    const hobby = hobbyInput.value.trim();

    // Validation
    if (!name) {
        alert('Please enter a name!');
        nameInput.focus();
        return;
    }

    if (!age || age < 0 || age > 150) {
        alert('Please enter a valid age!');
        ageInput.focus();
        return;
    }

    if (!hobby) {
        alert('Please enter a hobby or interest!');
        hobbyInput.focus();
        return;
    }

    // Call backend to generate message via OpenAI
    generateBtn.disabled = true;
    const originalText = generateBtn.textContent;
    generateBtn.textContent = 'Generating...';

    try {
        const headers = { 'Content-Type': 'application/json' };
        const token = localStorage.getItem('bcg_token');
        if (token) headers['Authorization'] = `Bearer ${token}`;

        const resp = await fetch('/api/generate', {
            method: 'POST',
            headers,
            body: JSON.stringify({ name, age, hobby }),
        });

        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            console.error('Server error', err);
            alert(err?.error || 'Failed to generate message');
            return;
        }

        const data = await resp.json();
        const message = data.message || 'No message returned.';

        messageEl.textContent = message;
        cardSection.classList.remove('hidden');
        cardSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } catch (err) {
        console.error(err);
        alert('Network or server error. Check console for details.');
    } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = originalText || 'Generate Message';
    }
}

async function handleSignIn() {
    const password = prompt('Enter app password:');
    if (!password) return;

    try {
        const resp = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password }),
        });

        if (!resp.ok) {
            const err = await resp.json().catch(() => ({}));
            alert(err?.error || 'Login failed');
            return;
        }

        const data = await resp.json();
        localStorage.setItem('bcg_token', data.token);
        signInBtn.style.display = 'none';
        signOutBtn.style.display = '';
        alert('Signed in successfully');
    } catch (err) {
        console.error(err);
        alert('Login error');
    }
}

function handleSignOut() {
    localStorage.removeItem('bcg_token');
    signInBtn.style.display = '';
    signOutBtn.style.display = 'none';
    alert('Signed out');
}

function copyMessage() {
    const message = messageEl.textContent;
    navigator.clipboard.writeText(message).then(() => {
        const originalText = copyBtn.textContent;
        copyBtn.textContent = 'Copied! ✓';
        setTimeout(() => {
            copyBtn.textContent = originalText;
        }, 2000);
    });
}

function resetForm() {
    nameInput.value = '';
    ageInput.value = '';
    hobbyInput.value = '';
    cardSection.classList.add('hidden');
    nameInput.focus();
}

// Allow Enter key to generate message
document.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        generateMessage();
    }
});
