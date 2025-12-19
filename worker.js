// worker.js
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    // Utility to generate unique IDs
    const generateId = () => crypto.randomUUID();

    // --- MESSAGES ---
    if (path === '/messages') {
      if (method === 'GET') {
        const keys = await env.MESSAGES.list();
        const all = await Promise.all(keys.keys.map(k => env.MESSAGES.get(k.name, { type: 'json' })));
        return new Response(JSON.stringify(all), { status: 200 });
      }

      if (method === 'POST') {
        const data = await request.json();
        const id = generateId();
        data.id = id;
        await env.MESSAGES.put(id, JSON.stringify(data));
        return new Response(JSON.stringify(data), { status: 201 });
      }
    }

    if (path.startsWith('/messages/') && method === 'DELETE') {
      const id = path.split('/')[2];
      await env.MESSAGES.delete(id);
      return new Response('Deleted', { status: 200 });
    }

    // --- POLLS ---
    if (path === '/polls') {
      if (method === 'GET') {
        const keys = await env.POLLS.list();
        const all = await Promise.all(keys.keys.map(k => env.POLLS.get(k.name, { type: 'json' })));
        return new Response(JSON.stringify(all), { status: 200 });
      }

      if (method === 'POST') {
        const data = await request.json();
        const id = generateId();
        data.id = id;
        await env.POLLS.put(id, JSON.stringify(data));
        return new Response(JSON.stringify(data), { status: 201 });
      }
    }

    if (path.startsWith('/polls/') && method === 'DELETE') {
      const id = path.split('/')[2];
      await env.POLLS.delete(id);
      return new Response('Poll deleted', { status: 200 });
    }

    if (path.match(/^\/polls\/[^/]+\/vote$/) && method === 'POST') {
      const id = path.split('/')[2];
      const poll = await env.POLLS.get(id, { type: 'json' });
      if (!poll) return new Response('Poll not found', { status: 404 });

      const { option } = await request.json();
      if (option < 0 || option >= poll.options.length) return new Response('Invalid option', { status: 400 });

      poll.votes[option] = (poll.votes[option] || 0) + 1;
      await env.POLLS.put(id, JSON.stringify(poll));
      return new Response(JSON.stringify(poll), { status: 200 });
    }

    return new Response('Not found', { status: 404 });
  }
};
