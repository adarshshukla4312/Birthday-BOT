import { Hono } from 'hono';
import { cors } from 'hono/cors';
import OpenAI from 'openai';
import webpush from 'web-push';

const app = new Hono();

app.use('*', cors());

app.get('/api/contacts', async (c) => {
	const db = c.env.DB;
	const { results } = await db.prepare('SELECT * FROM contacts').all();
	return c.json(results);
});

app.post('/api/contacts', async (c) => {
	const db = c.env.DB;
	const body = await c.req.json();
	const id = crypto.randomUUID();
	
	await db.prepare(
		'INSERT INTO contacts (id, name, phone, birthday, relationship, notes, timezone) VALUES (?, ?, ?, ?, ?, ?, ?)'
	).bind(id, body.name, body.phone, body.birthday, body.relationship || null, body.notes || null, body.timezone || 'UTC').run();
	
	return c.json({ success: true, id });
});

app.post('/api/subscribe', async (c) => {
	const db = c.env.DB;
	const body = await c.req.json();
	const id = crypto.randomUUID();
	
	// Check if already exists (basic check by endpoint)
	const existing = await db.prepare('SELECT id FROM push_subscriptions WHERE endpoint = ?').bind(body.endpoint).first();
	
	if (existing) {
		await db.prepare('UPDATE push_subscriptions SET p256dh = ?, auth = ? WHERE id = ?')
			.bind(body.keys.p256dh, body.keys.auth, existing.id).run();
		return c.json({ success: true, id: existing.id });
	}
	
	await db.prepare(
		'INSERT INTO push_subscriptions (id, endpoint, p256dh, auth) VALUES (?, ?, ?, ?)'
	).bind(id, body.endpoint, body.keys.p256dh, body.keys.auth).run();
	
	return c.json({ success: true, id });
});

// For testing the cron locally via a route
app.get('/api/trigger-cron', async (c) => {
	await processCron(c.env);
	return c.json({ success: true });
});

async function processCron(env) {
	const db = env.DB;
	
	// Use today's date (assuming UTC for simple matching, can be enhanced with timezone)
	const today = new Date();
	const month = String(today.getMonth() + 1).padStart(2, '0');
	const day = String(today.getDate()).padStart(2, '0');
	const todayStr = `${month}-${day}`; // Assuming format YYYY-MM-DD or MM-DD is stored
	
	// Let's get all contacts and filter in JS to be safe with date formats
	const { results: contacts } = await db.prepare('SELECT * FROM contacts').all();
	
	const todayContacts = contacts.filter(c => {
		if (!c.birthday) return false;
		// birthday format might be YYYY-MM-DD
		return c.birthday.endsWith(todayStr);
	});
	
	if (todayContacts.length === 0) return;
	
	const openai = new OpenAI({
		apiKey: env.NVIDIA_NIM_API_KEY,
		baseURL: 'https://integrate.api.nvidia.com/v1',
	});
	
	webpush.setVapidDetails(
		env.VAPID_SUBJECT,
		env.VAPID_PUBLIC_KEY,
		env.VAPID_PRIVATE_KEY
	);
	
	const { results: subscriptions } = await db.prepare('SELECT * FROM push_subscriptions').all();
	
	for (const contact of todayContacts) {
		// Generate Message
		const prompt = `Write a birthday wish for ${contact.name}. Relationship: ${contact.relationship}. Notes: ${contact.notes}. Keep it short, cheerful, and under 80 words. Suitable for WhatsApp.`;
		
		try {
			const completion = await openai.chat.completions.create({
				model: "meta/llama-3.3-70b-instruct",
				messages: [{"role":"user","content": prompt}],
				temperature: 0.2,
				top_p: 0.7,
				max_tokens: 1024,
				stream: false
			});
			
			const message = completion.choices[0]?.message?.content?.trim();
			
			if (message) {
				const currentDate = today.toISOString().split('T')[0];
				
				// Save message
				await db.prepare('UPDATE contacts SET last_message = ?, last_message_date = ? WHERE id = ?')
					.bind(message, currentDate, contact.id).run();
					
				// Send Push
				const payload = JSON.stringify({
					title: `🎂 ${contact.name}'s birthday today!`,
					body: 'Tap to wish them.',
					url: `/?contactId=${contact.id}`
				});
				
				for (const sub of subscriptions) {
					try {
						await webpush.sendNotification({
							endpoint: sub.endpoint,
							keys: {
								p256dh: sub.p256dh,
								auth: sub.auth
							}
						}, payload);
					} catch (e) {
						console.error('Push error:', e);
						// If gone, we could delete it: if (e.statusCode === 410) ...
					}
				}
			}
		} catch (error) {
			console.error('Error generating message for', contact.name, error);
		}
	}
}

export default {
	fetch: app.fetch,
	async scheduled(event, env, ctx) {
		ctx.waitUntil(processCron(env));
	}
};
