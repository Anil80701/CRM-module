import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Search, 
  UserPlus, 
  MapPin, 
  Phone, 
  Stethoscope, 
  Building,
  Calendar,
  X,
  Plus,
  Clock,
  ChevronRight
} from 'lucide-react';
import { showToast } from '../components/Toast';

export default function HCPList() {
  const [hcps, setHcps] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Selected HCP details drawer
  const [selectedHcp, setSelectedHcp] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  
  // Add HCP Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newHcp, setNewHcp] = useState({
    doctor_name: '',
    specialization: '',
    hospital: '',
    city: '',
    phone: ''
  });

  const token = localStorage.getItem('token');
  const config = { headers: { Authorization: `Bearer ${token}` } };

  const fetchHcps = async (search = '') => {
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:8000/hcp${search ? `?search=${search}` : ''}`, config);
      setHcps(res.data);
    } catch (err) {
      showToast('Failed to fetch healthcare professionals.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHcps();
  }, [token]);

  // Fetch HCP timeline when selected
  const handleSelectHcp = async (hcp) => {
    setSelectedHcp(hcp);
    setTimelineLoading(true);
    try {
      const res = await axios.get(`http://localhost:8000/interactions?hcp_id=${hcp.id}`, config);
      setTimeline(res.data);
    } catch (err) {
      showToast('Could not retrieve interaction timeline.', 'error');
    } finally {
      setTimelineLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchHcps(searchQuery);
  };

  const handleAddHcp = async (e) => {
    e.preventDefault();
    if (!newHcp.doctor_name || !newHcp.hospital) {
      showToast('Doctor Name and Hospital are required fields.', 'error');
      return;
    }
    
    try {
      const res = await axios.post('http://localhost:8000/hcp', {
        doctor_name: newHcp.doctor_name,
        specialization: newHcp.specialization || 'General',
        hospital: newHcp.hospital,
        city: newHcp.city || 'Default',
        phone: newHcp.phone || ''
      }, config);
      
      setHcps([res.data, ...hcps]);
      setShowAddModal(false);
      setNewHcp({ doctor_name: '', specialization: '', hospital: '', city: '', phone: '' });
      showToast(`${res.data.doctor_name} successfully added to directory!`);
    } catch (err) {
      showToast(err.response?.data?.detail || 'Error creating HCP record.', 'error');
    }
  };

  return (
    <div className="space-y-6 animate-slide-in relative">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>Healthcare Professionals Directory</h1>
          <p className="text-muted">Browse, search, and audit profiles of registered doctors and check clinic timelines.</p>
        </div>
        <button 
          onClick={() => setShowAddModal(true)} 
          className="btn btn-primary"
        >
          <UserPlus className="w-4 h-4" />
          Add Practitioner
        </button>
      </div>

      {/* Search and Filters */}
      <form onSubmit={handleSearch} className="flex gap-3">
        <div style={{ position: 'relative', flex: 1 }}>
          <Search className="w-5 h-5" style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
          <input
            type="text"
            placeholder="Search by doctor name, specialization, or clinic/hospital..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="form-input"
            style={{ paddingLeft: '2.75rem' }}
          />
        </div>
        <button type="submit" className="btn btn-secondary">
          Find
        </button>
        {searchQuery && (
          <button 
            type="button" 
            onClick={() => { setSearchQuery(''); fetchHcps(''); }} 
            className="btn btn-outline"
          >
            Clear
          </button>
        )}
      </form>

      {/* Grid List */}
      {loading ? (
        <div className="text-center py-12 text-muted">Retrieving doctor directories...</div>
      ) : hcps.length > 0 ? (
        <div className="grid grid-cols-3 gap-6">
          {hcps.map((hcp) => (
            <div 
              key={hcp.id} 
              className="card flex flex-col justify-between"
              style={{ 
                cursor: 'pointer',
                border: selectedHcp?.id === hcp.id ? '2px solid var(--primary)' : '1px solid var(--border-color)',
                boxShadow: selectedHcp?.id === hcp.id ? '0 10px 15px -3px rgba(37, 99, 235, 0.1)' : 'none'
              }}
              onClick={() => handleSelectHcp(hcp)}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div style={{
                    padding: '0.625rem',
                    borderRadius: '0.75rem',
                    backgroundColor: '#EFF6FF',
                    color: '#2563EB'
                  }}>
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: 0 }}>{hcp.doctor_name}</h3>
                    <span className="badge badge-info" style={{ fontSize: '0.675rem', padding: '0.125rem 0.5rem', marginTop: '0.25rem' }}>
                      {hcp.specialization}
                    </span>
                  </div>
                </div>
                
                <hr style={{ border: 'none', borderTop: '1px solid #F1F5F9', margin: '0.75rem 0' }} />
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.825rem', color: '#475569' }}>
                  <div className="flex items-center gap-2">
                    <Building className="w-4 h-4 text-slate-400" />
                    <span>{hcp.hospital}</span>
                  </div>
                  {hcp.city && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>{hcp.city}</span>
                    </div>
                  )}
                  {hcp.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400" />
                      <span>{hcp.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Open Timeline
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card text-center py-12 text-muted">
          No healthcare professionals match your search criteria. Add one to start logging interactions!
        </div>
      )}

      {/* HCP Timeline Side-Drawer */}
      {selectedHcp && (
        <div style={{
          position: 'fixed',
          top: 0,
          right: 0,
          width: '450px',
          height: '100vh',
          backgroundColor: '#FFFFFF',
          boxShadow: '-10px 0 30px rgba(0,0,0,0.15)',
          borderLeft: '1px solid var(--border-color)',
          zIndex: 40,
          padding: '2rem',
          display: 'flex',
          flexDirection: 'column',
          animation: 'slideInRight 0.3s ease-out'
        }}>
          <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
            <div className="flex items-center gap-2">
              <Stethoscope className="w-6 h-6 text-blue-600" />
              <h2 style={{ margin: 0, fontSize: '1.25rem' }}>HCP Audit</h2>
            </div>
            <button 
              onClick={() => setSelectedHcp(null)} 
              className="p-2 rounded-xl hover:bg-slate-100 transition"
            >
              <X className="w-5 h-5 text-slate-400" />
            </button>
          </div>

          {/* Profile Quick view */}
          <div style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid var(--border-color)',
            borderRadius: '0.75rem',
            padding: '1.25rem',
            marginBottom: '2rem'
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.5rem', color: '#1E293B' }}>
              {selectedHcp.doctor_name}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem', fontSize: '0.8rem', color: '#475569' }}>
              <span>Specialization: <strong style={{ color: '#334155' }}>{selectedHcp.specialization}</strong></span>
              <span>Hospital: <strong style={{ color: '#334155' }}>{selectedHcp.hospital}</strong></span>
              {selectedHcp.city && <span>City: <strong style={{ color: '#334155' }}>{selectedHcp.city}</strong></span>}
              {selectedHcp.phone && <span>Phone: <strong style={{ color: '#334155' }}>{selectedHcp.phone}</strong></span>}
            </div>
          </div>

          {/* Timeline Feed */}
          <h4 style={{ fontSize: '0.85rem', fontWeight: 700, textTransform: 'uppercase', tracking: 'wider', color: '#64748B', marginBottom: '1rem' }}>
            Interaction History
          </h4>

          <div style={{ flex: 1, overflowY: 'auto', paddingRight: '0.5rem' }}>
            {timelineLoading ? (
              <div className="text-center py-6 text-muted text-sm">Loading historical summaries...</div>
            ) : timeline.length > 0 ? (
              <div className="timeline">
                {timeline.map((log) => (
                  <div key={log.id} className="timeline-item">
                    <div className="timeline-date flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{log.meeting_date}</span>
                    </div>
                    <div className="timeline-content">
                      <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--primary)', display: 'block', marginBottom: '0.25rem' }}>
                        Products: {log.products}
                      </span>
                      <p style={{ fontSize: '0.775rem', color: '#334155', fontWeight: 500, margin: 0 }}>
                        {log.discussion_summary}
                      </p>
                      {log.notes && (
                        <div style={{
                          marginTop: '0.5rem',
                          paddingTop: '0.5rem',
                          borderTop: '1px dashed #E2E8F0',
                          fontSize: '0.725rem',
                          color: '#64748B',
                          fontStyle: 'italic'
                        }}>
                          Notes: {log.notes}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted text-sm flex flex-col items-center gap-2">
                <Clock className="w-8 h-8 text-slate-300" />
                <span>No logged sessions found.</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add HCP Modal */}
      {showAddModal && (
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
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '2rem', animation: 'scaleUp 0.2s ease-out' }}>
            <div className="flex justify-between items-center" style={{ marginBottom: '1.5rem' }}>
              <h2 style={{ margin: 0 }}>Register New Practitioner</h2>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            
            <form onSubmit={handleAddHcp} className="space-y-4">
              <div className="form-group">
                <label className="form-label">Doctor Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Dr. Ravi Shekhar"
                  value={newHcp.doctor_name}
                  onChange={(e) => setNewHcp({ ...newHcp, doctor_name: e.target.value })}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Specialization</label>
                <input
                  type="text"
                  placeholder="e.g. Cardiology, Pediatrician"
                  value={newHcp.specialization}
                  onChange={(e) => setNewHcp({ ...newHcp, specialization: e.target.value })}
                  className="form-input"
                />
              </div>

              <div className="form-group">
                <label className="form-label">Hospital / Clinic *</label>
                <input
                  type="text"
                  placeholder="e.g. Apollo Hospital"
                  value={newHcp.hospital}
                  onChange={(e) => setNewHcp({ ...newHcp, hospital: e.target.value })}
                  className="form-input"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="form-group">
                  <label className="form-label">City</label>
                  <input
                    type="text"
                    placeholder="e.g. Chennai"
                    value={newHcp.city}
                    onChange={(e) => setNewHcp({ ...newHcp, city: e.target.value })}
                    className="form-input"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="text"
                    placeholder="e.g. +91-98765-43210"
                    value={newHcp.phone}
                    onChange={(e) => setNewHcp({ ...newHcp, phone: e.target.value })}
                    className="form-input"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3" style={{ marginTop: '2rem' }}>
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="btn btn-outline"
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Practitioner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      
      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); }
          to { transform: translateX(0); }
        }
        @keyframes scaleUp {
          from { transform: scale(0.95); opacity: 0; }
          to { transform: scale(1); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
