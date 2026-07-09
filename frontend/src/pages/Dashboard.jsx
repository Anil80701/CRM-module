import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Users, 
  Calendar, 
  Clock, 
  FileSpreadsheet, 
  PlusCircle, 
  ArrowRight,
  TrendingUp
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts';
import StatCard from '../components/StatCard';
import { showToast } from '../components/Toast';

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [hcps, setHcps] = useState([]);
  const [interactions, setInteractions] = useState([]);
  const token = localStorage.getItem('token');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        // Parallel fetching
        const [hcpRes, intRes] = await Promise.all([
          axios.get('http://localhost:8000/hcp', config),
          axios.get('http://localhost:8000/interactions', config)
        ]);

        setHcps(hcpRes.data);
        setInteractions(intRes.data);
      } catch (err) {
        console.error('Error fetching dashboard statistics', err);
        showToast('Error loading dashboard analytics.', 'error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  // Calculations
  const totalHcps = hcps.length;
  
  const todayVisits = interactions.filter(i => {
    const dateStr = i.meeting_date?.toLowerCase() || '';
    return dateStr.includes('today') || dateStr.includes(new Date().toISOString().split('T')[0]);
  }).length;

  const pendingFollowups = interactions.filter(i => i.followup_date && i.followup_date.trim() !== '').length;

  // Process data for charts
  // 1. Products discussed chart data
  const getProductChartData = () => {
    const counts = {};
    interactions.forEach(item => {
      const prods = item.products.split(',').map(p => p.trim());
      prods.forEach(p => {
        if (p) counts[p] = (counts[p] || 0) + 1;
      });
    });
    return Object.keys(counts).map(name => ({ name, count: counts[name] }));
  };

  // 2. Doctor Feedback pie chart data
  const getFeedbackChartData = () => {
    const counts = {};
    interactions.forEach(item => {
      let fb = 'Neutral';
      const text = item.feedback.toLowerCase();
      if (text.includes('positive') || text.includes('interested')) {
        fb = 'Positive';
      } else if (text.includes('negative') || text.includes('busy') || text.includes('skeptical')) {
        fb = 'Critical';
      }
      counts[fb] = (counts[fb] || 0) + 1;
    });
    return Object.keys(counts).map(name => ({ name, value: counts[name] }));
  };

  const productData = getProductChartData();
  const feedbackData = getFeedbackChartData();
  const COLORS = ['#10B981', '#6366F1', '#F59E0B'];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full" style={{ minHeight: '60vh' }}>
        <div style={{
          width: '50px',
          height: '50px',
          border: '5px solid #E2E8F0',
          borderTopColor: '#2563EB',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite'
        }} />
        <span className="text-muted mt-4 font-medium">Assembling Dashboard...</span>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-slide-in">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1>HCP Performance Dashboard</h1>
          <p className="text-muted">Real-time analytical view of field representative interactions and follow-ups.</p>
        </div>
        <button 
          onClick={() => navigate('/log')}
          className="btn btn-primary shadow-lg"
          style={{ padding: '0.625rem 1.25rem' }}
        >
          <PlusCircle className="w-5 h-5" />
          Log Interaction
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-4 gap-6">
        <StatCard 
          title="Total Listed HCPs" 
          value={totalHcps} 
          icon={<Users className="w-6 h-6" />}
          color="blue" 
          description="Assigned practitioners"
        />
        <StatCard 
          title="Visits Logged Today" 
          value={todayVisits} 
          icon={<Calendar className="w-6 h-6" />}
          color="teal" 
          description="Dr. visits registered"
        />
        <StatCard 
          title="Active Follow-ups" 
          value={pendingFollowups} 
          icon={<Clock className="w-6 h-6" />}
          color="orange" 
          description="Reminders in queue"
        />
        <StatCard 
          title="Total Logged Reports" 
          value={interactions.length} 
          icon={<FileSpreadsheet className="w-6 h-6" />}
          color="indigo" 
          description="Historical session database"
        />
      </div>

      {/* Analytics Section */}
      <div className="grid grid-cols-12 gap-6" style={{ marginTop: '2rem' }}>
        {/* Product Discussed Bar Chart */}
        <div className="card grid-cols-8" style={{ gridColumn: 'span 8', minHeight: '380px' }}>
          <div className="flex items-center justify-between" style={{ marginBottom: '1.5rem' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Products Discussed Frequency</h2>
            <div className="badge badge-info">
              <TrendingUp className="w-3 h-3 mr-1" />
              Volume
            </div>
          </div>
          
          <div style={{ width: '100%', height: '280px' }}>
            {productData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <YAxis stroke="#94A3B8" fontSize={11} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: '#1E293B', 
                      color: '#F8FAFC', 
                      borderRadius: '8px', 
                      border: 'none',
                      fontSize: '12px'
                    }} 
                  />
                  <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} barSize={40} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted">
                No product discussions recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Doctor Feedback Ratio Chart */}
        <div className="card grid-cols-4" style={{ gridColumn: 'span 4', minHeight: '380px' }}>
          <h2 style={{ fontSize: '1.1rem', marginBottom: '1.5rem' }}>HCP Reception Ratio</h2>
          <div className="flex flex-col items-center justify-center" style={{ height: '240px' }}>
            {feedbackData.length > 0 ? (
              <div style={{ width: '100%', height: '180px', position: 'relative' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={feedbackData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {feedbackData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                {/* Labels in center */}
                <div style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  textAlign: 'center'
                }}>
                  <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#334155' }}>
                    {interactions.length}
                  </span>
                  <span style={{ fontSize: '0.625rem', color: '#94A3B8', display: 'block', textTransform: 'uppercase' }}>
                    Interactions
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-muted">No feedback logged.</div>
            )}

            {/* Custom Legend */}
            <div className="flex gap-4" style={{ marginTop: '1rem', fontSize: '0.75rem', fontWeight: 600 }}>
              {feedbackData.map((entry, idx) => (
                <div key={entry.name} className="flex items-center gap-1.5">
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: COLORS[idx % COLORS.length] }} />
                  <span style={{ color: '#475569' }}>{entry.name}: {entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Interactions Feed */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="flex items-center justify-between" style={{ marginBottom: '1.25rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Recent Representative Visits</h2>
          <button 
            onClick={() => navigate('/history')}
            className="btn btn-outline"
            style={{ padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}
          >
            Full Log
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {interactions.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {interactions.slice(0, 3).map((item) => (
              <div key={item.id} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '1rem',
                backgroundColor: '#FAFBFD',
                borderRadius: '0.75rem',
                border: '1px solid #F1F5F9'
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  <span style={{ fontWeight: 700, color: '#1E293B', fontSize: '0.9rem' }}>
                    {item.hcp?.doctor_name || 'Unknown Doctor'}
                  </span>
                  <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {item.hcp?.hospital || 'Hospital'} • discussed: <strong style={{ color: '#475569' }}>{item.products}</strong>
                  </span>
                </div>
                
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
                  <div className="flex flex-col items-end">
                    <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                      {item.meeting_date}
                    </span>
                    {item.followup_date && (
                      <span style={{ fontSize: '0.675rem', color: '#D97706', fontWeight: 500, marginTop: '0.25rem' }}>
                        Followup: {item.followup_date}
                      </span>
                    )}
                  </div>
                  
                  <div className="badge badge-success" style={{ fontSize: '0.75rem' }}>
                    {item.feedback}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-6 text-muted">
            No interactions recorded yet. Click 'Log Interaction' to register your first meeting!
          </div>
        )}
      </div>
    </div>
  );
}
