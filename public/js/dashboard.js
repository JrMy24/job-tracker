// public/js/dashboard.js
// Gère l'ouverture de la modale, le CRUD des candidatures via l'API,
// et la mise à jour du délai de relance.

document.addEventListener('DOMContentLoaded', () => {
  const overlay = document.getElementById('modal-overlay');
  const form = document.getElementById('app-form');
  const modalTitle = document.getElementById('modal-title');
  const modalError = document.getElementById('modal-error');
  const btnAdd = document.getElementById('btn-add');
  const btnClose = document.getElementById('modal-close');
  const btnCancel = document.getElementById('modal-cancel');
  const tbody = document.getElementById('apps-tbody');
  const relanceDelayInput = document.getElementById('relance-delay');

  let mode = 'create'; // 'create' | 'edit'

  function openModal() {
    overlay.classList.add('open');
  }

  function closeModal() {
    overlay.classList.remove('open');
    form.reset();
    modalError.textContent = '';
  }

  function openCreateModal() {
    mode = 'create';
    modalTitle.textContent = 'Nouvelle candidature';
    document.getElementById('app-id').value = '';
    document.getElementById('sent_date').value = new Date().toISOString().slice(0, 10);
    document.getElementById('status').value = 'envoye';
    openModal();
  }

  function openEditModal(row) {
    mode = 'edit';
    modalTitle.textContent = 'Modifier la candidature';
    document.getElementById('app-id').value = row.dataset.id;
    document.getElementById('company').value = row.dataset.company;
    document.getElementById('position').value = row.dataset.position;
    document.getElementById('contact_name').value = row.dataset.contact_name;
    document.getElementById('contact_email').value = row.dataset.contact_email;
    document.getElementById('sent_date').value = row.dataset.sent_date;
    document.getElementById('status').value = row.dataset.status;
    document.getElementById('notes').value = row.dataset.notes;
    openModal();
  }

  btnAdd.addEventListener('click', openCreateModal);
  btnClose.addEventListener('click', closeModal);
  btnCancel.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) closeModal();
  });

  // --- Soumission du formulaire (création ou édition) ---
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    modalError.textContent = '';

    const id = document.getElementById('app-id').value;
    const payload = {
      company: document.getElementById('company').value.trim(),
      position: document.getElementById('position').value.trim(),
      contact_name: document.getElementById('contact_name').value.trim(),
      contact_email: document.getElementById('contact_email').value.trim(),
      sent_date: document.getElementById('sent_date').value,
      status: document.getElementById('status').value,
      notes: document.getElementById('notes').value.trim(),
    };

    const url = mode === 'create' ? '/api/applications' : `/api/applications/${id}`;
    const method = mode === 'create' ? 'POST' : 'PUT';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        modalError.textContent = data.error || 'Une erreur est survenue.';
        return;
      }

      window.location.reload();
    } catch (err) {
      modalError.textContent = 'Erreur réseau. Vérifie que le serveur tourne bien.';
    }
  });

  // --- Actions sur les lignes (edit / delete / relancer) ---
  tbody?.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;

    const action = btn.dataset.action;
    const id = btn.dataset.id;
    const row = tbody.querySelector(`tr[data-id="${id}"]`);

    if (action === 'edit') {
      openEditModal(row);
    }

    if (action === 'delete') {
      if (!confirm('Supprimer cette candidature ? Cette action est irréversible.')) return;
      try {
        const res = await fetch(`/api/applications/${id}`, { method: 'DELETE' });
        if (res.ok) {
          window.location.reload();
        } else {
          alert('Impossible de supprimer cette candidature.');
        }
      } catch (err) {
        alert('Erreur réseau.');
      }
    }

    if (action === 'relancer') {
      try {
        const res = await fetch(`/api/applications/${id}/relancer`, { method: 'POST' });
        if (res.ok) {
          window.location.reload();
        } else {
          alert('Impossible de marquer la relance.');
        }
      } catch (err) {
        alert('Erreur réseau.');
      }
    }
  });

  // --- Mise à jour du délai de relance ---
  let relanceTimeout;
  relanceDelayInput?.addEventListener('change', () => {
    clearTimeout(relanceTimeout);
    relanceTimeout = setTimeout(async () => {
      const value = parseInt(relanceDelayInput.value, 10);
      if (!value || value < 1) return;

      try {
        const res = await fetch('/api/settings/relance-delay', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ relance_delay_days: value }),
        });
        if (res.ok) {
          window.location.reload();
        }
      } catch (err) {
        console.error('Erreur mise à jour délai de relance', err);
      }
    }, 400);
  });
});
