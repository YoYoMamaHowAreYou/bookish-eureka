// client.js
const baseUrl = 'https://low-tide.lowtide.workers.dev'; // root URL of your deployed worker
const messagesContainer = document.querySelector('.messages-container');
const messageInput = document.querySelector('.message-input');
const sendBtn = document.querySelector('.send-btn');
const createPollBtn = document.querySelector('.create-poll-btn');

let userName = 'Anonymous';
let isAdmin = false; // you can toggle for testing

// Helper to create message element
function createMessageElement(msg) {
    const div = document.createElement('div');
    div.className = 'message';
    if (msg.bottle) div.classList.add('bottle-message');

    const header = document.createElement('div');
    header.className = 'message-header';

    const meta = document.createElement('div');
    meta.className = 'message-meta';
    const author = document.createElement('span');
    author.className = 'message-author';
    author.textContent = msg.author;

    const time = document.createElement('span');
    time.className = 'message-time';
    time.textContent = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    meta.append(author, time);
    header.appendChild(meta);

    const content = document.createElement('div');
    content.className = 'message-content';
    content.textContent = msg.content;

    div.append(header, content);

    // Admin delete
    if (isAdmin) {
        const actions = document.createElement('div');
        actions.className = 'message-actions';
        const delBtn = document.createElement('button');
        delBtn.className = 'delete-btn';
        delBtn.textContent = 'Delete';
        delBtn.onclick = async () => {
            await fetch(`${baseUrl}/messages/${msg.id}`, { method: 'DELETE' });
            div.remove();
        };
        actions.appendChild(delBtn);
        div.appendChild(actions);
    }

    return div;
}

// Fetch messages
async function loadMessages() {
    const res = await fetch(`${baseUrl}/messages`);
    const data = await res.json();
    messagesContainer.innerHTML = '';
    data.forEach(msg => messagesContainer.appendChild(createMessageElement(msg)));
}

// Send message
async function sendMessage() {
    const content = messageInput.value.trim();
    if (!content) return;

    const bottle = content.startsWith('/bottle'); // type /bottle to send ephemeral message
    const payload = {
        author: userName,
        content: bottle ? content.replace('/bottle ', '') : content,
        bottle: bottle,
        timestamp: Date.now()
    };

    const res = await fetch(`${baseUrl}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    const msg = await res.json();
    messagesContainer.appendChild(createMessageElement(msg));
    messageInput.value = '';
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') sendMessage();
});

// Polls
async function loadPolls() {
    const pollCards = document.querySelectorAll('.poll-card');
    pollCards.forEach(c => c.remove());

    const res = await fetch(`${baseUrl}/polls`);
    const polls = await res.json();
    const main = document.querySelector('main');

    polls.forEach(poll => {
        const card = document.createElement('div');
        card.className = 'card poll-card';

        const header = document.createElement('div');
        header.className = 'poll-header';
        const question = document.createElement('h3');
        question.className = 'poll-question';
        question.textContent = poll.question;

        const info = document.createElement('div');
        info.className = 'poll-info';
        info.textContent = `Created by ${poll.author} • ${poll.votes.reduce((a,v)=>a+v,0)} votes`;

        header.append(question, info);
        card.appendChild(header);

        const optionsDiv = document.createElement('div');
        optionsDiv.className = 'poll-options';

        poll.options.forEach((opt, i) => {
            const btn = document.createElement('button');
            btn.className = 'poll-option';
            btn.style.setProperty('--progress', `${poll.votes[i] || 0}%`);
            btn.onclick = async () => {
                await fetch(`${baseUrl}/polls/${poll.id}/vote`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ option: i })
                });
                loadPolls();
            };

            const text = document.createElement('span');
            text.className = 'poll-option-text';
            text.textContent = opt;

            const votesDiv = document.createElement('div');
            votesDiv.className = 'poll-votes';
            const voteCount = document.createElement('span');
            voteCount.className = 'vote-count';
            voteCount.textContent = poll.votes[i] || 0;

            const votePerc = document.createElement('span');
            votePerc.className = 'vote-percentage';
            const total = poll.votes.reduce((a,v)=>a+v,0) || 1;
            votePerc.textContent = `${Math.round((poll.votes[i]||0)/total*100)}%`;

            votesDiv.append(voteCount, votePerc);
            btn.append(text, votesDiv);
            optionsDiv.appendChild(btn);
        });

        card.appendChild(optionsDiv);

        if (isAdmin) {
            const actions = document.createElement('div');
            actions.className = 'message-actions';
            const delBtn = document.createElement('button');
            delBtn.className = 'delete-btn';
            delBtn.textContent = 'Delete Poll';
            delBtn.onclick = async () => {
                await fetch(`${baseUrl}/polls/${poll.id}`, { method: 'DELETE' });
                loadPolls();
            };
            actions.appendChild(delBtn);
            card.appendChild(actions);
        }

        main.appendChild(card);
    });
}

createPollBtn.addEventListener('click', async () => {
    const question = prompt('Poll question:');
    const options = prompt('Options (comma separated):');
    if (!question || !options) return;

    const payload = {
        author: userName,
        question,
        options: options.split(',').map(o => o.trim()),
        votes: Array(options.split(',').length).fill(0)
    };

    await fetch(`${baseUrl}/polls`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });

    loadPolls();
});

// Initial load
loadMessages();
loadPolls();

// Optional: Poll refresh every 10 seconds
setInterval(() => {
    loadMessages();
    loadPolls();
}, 10000);
