import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, 
  Edit3, 
  Trash2, 
  Calendar, 
  FileText, 
  Check, 
  AlertCircle, 
  X,
  MessageSquare,
  Sparkles
} from 'lucide-react';
import { showToast } from '../components/Toast';

export default function InteractionHistory() {
  const [interactions, setInteractions] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Edit Modal States
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    id: null,
    doctor_name: '',
    hospital: '',
    meeting_date: '',
    products: '',
    discussion_summary: '',
    feedback: '',
    sample_requested: false,
    followup_date: '',
    notes: ''
  });

  // Delete Modal States
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const fetchInteractions = async (search = '') => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:8000/interactions${search ? `?search=${search}` : ''}`, config);
      setInteractions(res.data);
    } catch (err) {
      showToast('Could not load interactions history.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInteractions();
  }, [token]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchInteractions(searchQuery);
    setCurrentPage(1);
  };

  // Delete flow
  const triggerDeleteConfirm = (id) => {
    setDeleteTargetId(id);
    setShowDeleteModal(true);
  };

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await axios.delete(`http://localhost:8000/interaction/${deleteTargetId}`, config);
      setInteractions(interactions.filter(item => item.id !== deleteTargetId));
      showToast('Session log successfully deleted.');
      setShowDeleteModal(false);
      setDeleteTargetId(null);
    } catch (err) {
      showToast('Failed to delete interaction log.', 'error');
    }
  };

  // Edit flow
  const triggerEdit = (item) => {
    setEditForm({
      id: item.id,
      doctor_name: item.hcp?.doctor_name || '',
      hospital: item.hcp?.hospital || '',
      meeting_date: item.meeting_date,
      products: item.products,
      discussion_summary: item.discussion_summary,
      feedback: item.feedback,
      sample_requested: item.sample_requested,
      followup_date: item.followup_date || '',
      notes: item.notes || ''
    });
    setShowEditModal(true);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editForm.meeting_date || !editForm.discussion_summary || !editForm.feedback) {
      showToast('Meeting Date, Summary, and Feedback are required fields.', 'error');
      return;
    }

    try {
      const res = await axios.put(`http://localhost:8000/interaction/${editForm.id}`, {
        meeting_date: editForm.meeting_date,
        discussion_summary: editForm.discussion_summary,
        products: editForm.products,
        feedback: editForm.feedback,
        sample_requested: editForm.sample_requested,
        followup_date: editForm.followup_date,
        notes: editForm.notes
      }, config);

      // Merge and update UI state
      setInteractions(interactions.map(item => {
        if (item.id === editForm.id) {
          return {
            ...item,
            ...res.data,
            hcp: {
              ...item.hcp,
              doctor_name: editForm.doctor_name,
              hospital: editForm.hospital
            }
          };
        }
        return item;
      }));

      showToast('Session log successfully updated!');
      setShowEditModal(false);
    } catch (err) {
      showToast('Error editing interaction.', 'error');
    }
  };

  // Pagination calculation
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = interactions.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(interactions.length / itemsPerPage);

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>Interaction Logs History</h1>
          <p className="text-muted">Review, edit, or delete representative-HCP visit logs from the database.</p>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex gap-3">
        <div style={{ position: 'relative', flex: 1 }}>
          <Search className="w-5 h-5" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input
            type="text"
            placeholder="Filter logs by doctor, clinic, products, or feedback keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '2.75rem' }}
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          Filter
        </button>
        {searchQuery && (
          <button 
            type="button" 
            onClick={() => { setSearchQuery(''); fetchInteractions(''); }} 
            className="btn btn-outline"
          >
            Reset
          </button>
        )}
      </form>

      {/* Table Data */}
      {loading ? (
        <div className="text-center py-12 text-muted">Auditing visit records...</div>
      ) : interactions.length > 0 ? (
        <div className="space-y-4">
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Healthcare Practitioner</th>
                  <th>Hospital/Clinic</th>
                  <th>Session Date</th>
                  <th>Products discussed</th>
                  <th>HCP Feedback</th>
                  <th>Sample Given</th>
                  <th>Next Followup</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {currentItems.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="font-semibold text-slate-800">
                        {item.hcp?.doctor_name || 'Dr. Unknown'}
                      </div>
                      <span className="text-[10px] text-teal-600 uppercase font-bold">
                        {item.hcp?.specialization || 'Medicine'}
                      </span>
                    </td>
                    <td>{item.hcp?.hospital || 'General Clinic'}</td>
                    <td>
                      <span className="badge badge-neutral">{item.meeting_date}</span>
                    </td>
                    <td>
                      <span className="font-medium text-slate-700">{item.products || 'None'}</span>
                    </td>
                    <td>
                      <span className={`badge ${
                        item.feedback.toLowerCase().includes('positive') || item.feedback.toLowerCase().includes('interested')
                          ? 'badge-success'
                          : item.feedback.toLowerCase().includes('negative') || item.feedback.toLowerCase().includes('skeptical')
                          ? 'badge-warning'
                          : 'badge-info'
                      }`}>
                        {item.feedback}
                      </span>
                    </td>
                    <td>
                      {item.sample_requested ? (
                        <span className="badge badge-success" style={{ display: 'inline-flex', gap: '0.25rem' }}>
                          <Check className="w-3 h-3" /> Yes
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs font-semibold">No</span>
                      )}
                    </td>
                    <td>
                      {item.followup_date ? (
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#D97706' }}>
                          {item.followup_date}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-xs">-</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div className="flex gap-2" style={{ justifyContent: 'flex-end' }}>
                        <button 
                          onClick={() => triggerEdit(item)}
                          className="btn btn-outline"
                          style={{ padding: '0.4rem', borderRadius: '0.5rem', color: 'var(--primary)' }}
                          title="Edit Log"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => triggerDeleteConfirm(item.id)}
                          className="btn btn-outline hover:bg-rose-50"
                          style={{ padding: '0.4rem', borderRadius: '0.5rem', color: '#EF4444' }}
                          title="Delete Log"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex justify-between items-center" style={{ padding: '0.5rem 0' }}>
              <span className="text-xs text-muted">
                Showing {indexOfFirstItem + 1}-{Math.min(indexOfLastItem, interactions.length)} of {interactions.length} entries
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  className="btn btn-outline"
                  style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    onClick={() => setCurrentPage(pageNum)}
                    className={`btn ${currentPage === pageNum ? 'btn-primary' : 'btn-outline'}`}
                    style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}
                  >
                    {pageNum}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  className="btn btn-outline"
                  style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="card text-center py-12 text-muted">
          No interaction logs present in history. Go to 'Log Interaction' to submit a report!
        </div>
      )}

      {/* Edit Interaction Modal */}
      {showEditModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '600px', padding: '2rem', animation: 'scaleUp 0.2s ease-out' }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                <h2 style={{ margin: 0 }}>Edit HCP Interaction Log</h2>
              </div>
              <button 
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <form onSubmit={handleUpdate} className="space-y-4">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Doctor Name</label>
                  <input
                    type="text"
                    value={editForm.doctor_name}
                    className="form-input"
                    style={{ backgroundColor: '#F8FAFC', cursor: 'not-allowed' }}
                    disabled
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Hospital</label>
                  <input
                    type="text"
                    value={editForm.hospital}
                    className="form-input"
                    style={{ backgroundColor: '#F8FAFC', cursor: 'not-allowed' }}
                    disabled
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Meeting Date *</label>
                  <input
                    type="text"
                    value={editForm.meeting_date}
                    onChange={(e) => setEditForm({ ...editForm, meeting_date: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Product(s) Discussed</label>
                  <input
                    type="text"
                    placeholder="e.g. CardioPlus, NeuroB"
                    value={editForm.products}
                    onChange={(e) => setEditForm({ ...editForm, products: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Discussion Summary *</label>
                <textarea
                  rows="3"
                  value={editForm.discussion_summary}
                  onChange={(e) => setEditForm({ ...editForm, discussion_summary: e.target.value })}
                  className="form-textarea"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">Feedback *</label>
                  <input
                    type="text"
                    value={editForm.feedback}
                    onChange={(e) => setEditForm({ ...editForm, feedback: e.target.value })}
                    className="form-input"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Next Followup Date</label>
                  <input
                    type="text"
                    value={editForm.followup_date}
                    onChange={(e) => setEditForm({ ...editForm, followup_date: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Additional Notes</label>
                <textarea
                  rows="2"
                  value={editForm.notes}
                  onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                  className="form-textarea"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="edit-samples"
                  checked={editForm.sample_requested}
                  onChange={(e) => setEditForm({ ...editForm, sample_requested: e.target.checked })}
                  style={{ width: '16px', height: '16px', accentColor: 'var(--primary)' }}
                />
                <label htmlFor="edit-samples" className="form-label" style={{ margin: 0, userSelect: 'none' }}>
                  Product Samples Were Requested
                </label>
              </div>

              <div className="flex justify-end gap-3" style={{ marginTop: '2rem' }}>
                <button 
                  type="button" 
                  onClick={() => setShowEditModal(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          backgroundColor: 'rgba(15, 23, 42, 0.4)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '2rem', textAlign: 'center', animation: 'scaleUp 0.2s ease-out' }}>
            <div style={{
              display: 'inline-flex',
              padding: '0.75rem',
              borderRadius: '50%',
              backgroundColor: '#FEF2F2',
              color: '#EF4444',
              marginBottom: '1rem'
            }}>
              <AlertCircle className="w-8 h-8" />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1E293B' }}>
              Delete Log Record?
            </h2>
            <p className="text-muted" style={{ marginBottom: '2rem' }}>
              Are you sure you want to permanently delete this interaction from the database? This action is irreversible.
            </p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setShowDeleteModal(false)}
                className="btn btn-outline"
                style={{ flex: 1 }}
              >
                No, Keep
              </button>
              <button 
                onClick={handleDelete}
                className="btn btn-danger"
                style={{ flex: 1 }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes scaleUp {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
