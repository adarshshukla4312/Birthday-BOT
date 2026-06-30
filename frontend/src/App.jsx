import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useSearchParams } from 'react-router-dom';
import { Gift, Plus, Send, Bell } from 'lucide-react';

// For simplicity, hardcode VAPID key and API URL
const PUBLIC_VAPID_KEY = 'BBsadUvnePk_reQEys0CZuWK7vQuG-z2bXjM-PrEaqNcHt2xFyGrGk23zEbQYfAxB_BZveep1-eUXYY1vM9cYxE';
const API_BASE = 'https://backend.adarshshukla4312.workers.dev';

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function Dashboard() {
  const [contacts, setContacts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    fetch(`${API_BASE}/api/contacts`)
      .then(res => res.json())
      .then(data => setContacts(data))
      .catch(err => console.error(err));
  }, []);

  const subscribePush = async () => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(PUBLIC_VAPID_KEY)
        });

        await fetch(`${API_BASE}/api/subscribe`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(subscription)
        });
        
        alert('Push notifications enabled!');
      } catch (err) {
        console.error('Failed to subscribe:', err);
      }
    }
  };

  return (
    <div className="glass-card animate-fade-in">
      <header>
        <h1>Birthdays</h1>
        <p className="subtitle">Never miss a special day again</p>
      </header>
      
      <div className="contacts-list">
        {contacts.map((c, i) => (
          <div key={c.id} className={`contact-item animate-fade-in delay-${(i % 3) + 1}`}>
            <div className="contact-info">
              <h3>{c.name}</h3>
              <p>{c.birthday} • {c.relationship}</p>
            </div>
            {c.last_message && (
              <span className="birthday-badge">Today!</span>
            )}
            {c.last_message && (
              <button 
                onClick={() => navigate(`/?contactId=${c.id}`)} 
                className="btn-secondary" 
                style={{width: 'auto', padding: '0.5rem 1rem', marginTop: 0}}
              >
                Wish
              </button>
            )}
          </div>
        ))}
        {contacts.length === 0 && (
          <p style={{textAlign: 'center', color: 'var(--text-secondary)'}}>No contacts added yet.</p>
        )}
      </div>

      <button onClick={() => navigate('/add')} style={{marginTop: '1.5rem'}}>
        <Plus size={20} /> Add Contact
      </button>

      <button onClick={subscribePush} className="btn-secondary" style={{marginTop: '1rem'}}>
        <Bell size={20} /> Enable Notifications
      </button>
    </div>
  );
}

function AddContact() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '', phone: '', birthday: '', relationship: '', notes: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await fetch(`${API_BASE}/api/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form)
    });
    navigate('/');
  };

  return (
    <div className="glass-card animate-fade-in">
      <header>
        <h2 style={{marginBottom: '0.5rem'}}>Add Contact</h2>
        <p className="subtitle">We'll remind you on their birthday</p>
      </header>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Name</label>
          <input required type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Rahul" />
        </div>
        <div className="form-group">
          <label>Phone Number</label>
          <input required type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+919876543210" />
        </div>
        <div className="form-group">
          <label>Birthday</label>
          <input required type="date" value={form.birthday} onChange={e => setForm({...form, birthday: e.target.value})} />
        </div>
        <div className="form-group">
          <label>Relationship</label>
          <input type="text" value={form.relationship} onChange={e => setForm({...form, relationship: e.target.value})} placeholder="Best Friend" />
        </div>
        <div className="form-group">
          <label>Notes / Inside Jokes</label>
          <textarea rows={3} value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Loves cricket, always late..."></textarea>
        </div>
        <button type="submit"><Plus size={20} /> Save Contact</button>
        <button type="button" className="btn-secondary" onClick={() => navigate('/')} style={{marginTop: '1rem'}}>Cancel</button>
      </form>
    </div>
  );
}

function BirthdayView({ contactId }) {
  const navigate = useNavigate();
  const [contact, setContact] = useState(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/contacts`)
      .then(res => res.json())
      .then(data => {
        const found = data.find(c => c.id === contactId);
        setContact(found);
      });
  }, [contactId]);

  if (!contact) return <div className="glass-card animate-fade-in"><p>Loading...</p></div>;

  const sendWhatsApp = () => {
    const text = encodeURIComponent(contact.last_message || 'Happy Birthday!');
    const phone = contact.phone.replace(/[^0-9]/g, '');
    window.location.href = `https://wa.me/${phone}?text=${text}`;
  };

  return (
    <div className="glass-card animate-fade-in">
      <header>
        <h1 style={{fontSize: '2rem'}}>{contact.name}'s Birthday</h1>
        <p className="subtitle">Send them a wish today!</p>
      </header>

      <div className="message-container animate-fade-in delay-1">
        {contact.last_message ? contact.last_message : "Generating message..."}
      </div>

      <button onClick={sendWhatsApp} className="btn-whatsapp animate-fade-in delay-2">
        <Send size={20} /> Send on WhatsApp
      </button>

      <button onClick={() => navigate('/')} className="btn-secondary animate-fade-in delay-3" style={{marginTop: '1rem'}}>
        Back to Dashboard
      </button>
    </div>
  );
}

function AppContent() {
  const [searchParams] = useSearchParams();
  const contactId = searchParams.get('contactId');

  if (contactId) {
    return <BirthdayView contactId={contactId} />;
  }

  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/add" element={<AddContact />} />
    </Routes>
  );
}

function App() {
  return (
    <div className="app-container">
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </div>
  );
}

export default App;
