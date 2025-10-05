import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ticketsAPI, authAPI } from '../services/api';
import axios from 'axios';
import { 
  AlertTriangle, 
  BarChart3, 
  Clock, 
  Users, 
  Ticket, 
  TrendingUp,
  TrendingDown,
  CheckCircle,
  Circle,
  Play,
  UserPlus,
  Settings,
  Shield,
  Eye,
  Edit3,
  Trash2,
  RefreshCw,
  Filter,
  Search,
  Download,
  Upload,
  Activity,
  Target,
  Award,
  Zap,
  X
} from 'lucide-react';

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    breached: 0,
    totalUsers: 0,
    activeAgents: 0,
    avgResolutionTime: 0,
    slaCompliance: 0
  });
  const [breachedTickets, setBreachedTickets] = useState([]);
  const [allTickets, setAllTickets] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [userFilters, setUserFilters] = useState({
    role: 'all',
    search: ''
  });
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');
      
      // Fetch all tickets for stats
      const allTicketsResponse = await ticketsAPI.getTickets({ limit: 1000 });
      const allTickets = allTicketsResponse.data.items;
      
      // Fetch breached tickets
      const breachedResponse = await ticketsAPI.getSlaBreachedTickets();
      const breached = breachedResponse.data.tickets;
      
      // Fetch all users from API
      let allUsers = [];
      try {
        const usersResponse = await authAPI.getUsers();
        allUsers = usersResponse.data.users || [];
      } catch (error) {
        console.error('Error fetching users:', error);
        // If user fetching fails, continue with empty array
        allUsers = [];
      }

      // Calculate comprehensive stats
      const resolvedTickets = allTickets.filter(t => t.status === 'resolved');
      const totalResolutionTime = resolvedTickets.reduce((total, ticket) => {
        const created = new Date(ticket.createdAt);
        const resolved = new Date(ticket.updatedAt);
        return total + (resolved - created);
      }, 0);
      const avgResolutionTime = resolvedTickets.length > 0 
        ? Math.round(totalResolutionTime / resolvedTickets.length / (1000 * 60 * 60)) // hours
        : 0;

      // Calculate SLA compliance
      const slaCompliant = resolvedTickets.filter(ticket => {
        const created = new Date(ticket.createdAt);
        const resolved = new Date(ticket.updatedAt);
        const resolutionTime = resolved - created;
        const slaTime = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        return resolutionTime <= slaTime;
      }).length;
      const slaCompliance = resolvedTickets.length > 0 ? Math.round((slaCompliant / resolvedTickets.length) * 100) : 0;

      const stats = {
        total: allTickets.length,
        open: allTickets.filter(t => t.status === 'open').length,
        inProgress: allTickets.filter(t => t.status === 'in_progress').length,
        resolved: allTickets.filter(t => t.status === 'resolved').length,
        breached: breached.length,
        totalUsers: allUsers.length,
        activeAgents: allUsers.filter(u => u.role === 'agent' && u.isActive).length,
        avgResolutionTime,
        slaCompliance
      };
      
      setStats(stats);
      setBreachedTickets(breached);
      setAllTickets(allTickets);
      setAllUsers(allUsers);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError('Failed to fetch dashboard data: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <Circle className="w-4 h-4 text-blue-500" />;
      case 'in_progress': return <Play className="w-4 h-4 text-yellow-500" />;
      case 'resolved': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Circle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getPriorityBadge = (priority) => {
    switch (priority) {
      case 'low': return 'badge badge-low';
      case 'medium': return 'badge badge-medium';
      case 'high': return 'badge badge-high';
      case 'urgent': return 'badge badge-urgent';
      default: return 'badge';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleUserClick = (user) => {
    setSelectedUser(user);
    setShowUserModal(true);
  };

  const handleUserFilterChange = (key, value) => {
    setUserFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const filteredUsers = allUsers.filter(user => {
    if (userFilters.role !== 'all' && user.role !== userFilters.role) return false;
    if (userFilters.search && !user.name.toLowerCase().includes(userFilters.search.toLowerCase()) &&
        !user.email.toLowerCase().includes(userFilters.search.toLowerCase())) return false;
    return true;
  });

  const handleExport = async (endpoint, filename) => {
    try {
      setExportLoading(endpoint);
      // Use a safer way to get API base URL for browser environment
      const apiBaseUrl = import.meta.env.VITE_API_URL || '';
      const response = await axios.get(`${apiBaseUrl}/tickets/admin/export/${endpoint}`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        responseType: 'blob'
      });

      // Create blob link to download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export report. Please try again.');
    } finally {
      setExportLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Error Loading Dashboard</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
        <button onClick={fetchDashboardData} className="btn btn-primary">
          Try Again
        </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
          Admin Dashboard
        </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Complete system oversight and management
        </p>
      </div>

        {/* Navigation Tabs */}
        <div className="mb-8">
          <div className="border-b border-gray-200 dark:border-gray-700">
            <nav className="-mb-px flex space-x-8">
              {[
                { id: 'overview', name: 'Overview', icon: BarChart3 },
                { id: 'users', name: 'User Management', icon: Users },
                { id: 'tickets', name: 'All Tickets', icon: Ticket },
                { id: 'reports', name: 'Reports', icon: Download }
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-primary-500 text-primary-600 dark:text-primary-400'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
                  }`}
                >
                  <tab.icon className="w-4 h-4 mr-2" />
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <>
            {/* Enhanced Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Ticket className="h-8 w-8 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Tickets</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.total}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">All time tickets</p>
            </div>
          </div>
        </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Users className="h-8 w-8 text-green-600 dark:text-green-400" />
            </div>
            <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Users</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.totalUsers}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Registered users</p>
            </div>
          </div>
        </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Shield className="h-8 w-8 text-purple-600 dark:text-purple-400" />
            </div>
            <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Active Agents</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.activeAgents}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Support agents</p>
            </div>
          </div>
        </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
          <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Target className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Compliance</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.slaCompliance}%</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Within 24-hour SLA</p>
            </div>
          </div>
        </div>
      </div>

            {/* Performance Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Clock className="h-8 w-8 text-orange-600 dark:text-orange-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Avg Resolution Time</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.avgResolutionTime}h</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Average time to resolve</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Resolved Tickets</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.resolved}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Successfully resolved</p>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="ml-4">
                    <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Breaches</p>
                    <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.breached}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Overdue tickets</p>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* User Management Tab */}
        {activeTab === 'users' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium text-gray-900 dark:text-white">User Management</h2>
                  <button className="btn btn-primary flex items-center">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add User
            </button>
          </div>
        </div>

              {/* User Filters */}
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Role
                    </label>
                    <select
                      value={userFilters.role}
                      onChange={(e) => handleUserFilterChange('role', e.target.value)}
                      className="input"
                    >
                      <option value="all">All Roles</option>
                      <option value="user">Users</option>
                      <option value="agent">Agents</option>
                      <option value="admin">Admins</option>
                    </select>
          </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Search
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search users..."
                        value={userFilters.search}
                        onChange={(e) => handleUserFilterChange('search', e.target.value)}
                        className="input pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex items-end">
                    <button className="btn btn-secondary w-full">
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Refresh
                    </button>
                  </div>
                </div>
              </div>

              {/* Users List */}
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredUsers.map((user) => (
                  <div key={user._id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer" onClick={() => handleUserClick(user)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <h3 className="text-sm font-medium text-gray-900 dark:text-white">{user.name}</h3>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.role === 'admin' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200' :
                          user.role === 'agent' ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200' :
                          'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200'
                        }`}>
                          {user.role}
                        </span>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          user.isActive ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' :
                          'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                        }`}>
                          {user.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <button className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                          <Eye className="w-4 h-4" />
                        </button>
                  </div>
                </div>
              </div>
            ))}
              </div>
            </div>
          </div>
        )}

        {/* All Tickets Tab */}
        {activeTab === 'tickets' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
              <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-medium text-gray-900 dark:text-white">All Tickets</h2>
                  <div className="flex items-center space-x-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400">
                      Total: {allTickets.length}
                    </span>
                    <span className="text-sm text-orange-600 dark:text-orange-400">
                      Unassigned: {allTickets.filter(t => !t.assignedTo).length}
                    </span>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-gray-200 dark:divide-gray-700">
                {allTickets.map((ticket) => (
                  <div key={ticket._id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700">
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-3">
                          <div className="flex-shrink-0">
                            {getStatusIcon(ticket.status)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                              {ticket.title}
                            </h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 truncate">
                              {ticket.description}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <span className={getPriorityBadge(ticket.priority)}>
                          {ticket.priority}
                        </span>
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          <div>Created by: {ticket.createdBy?.name || 'Unknown User'}</div>
                          <div>Assigned to: {ticket.assignedTo?.name || 'Unassigned'}</div>
                        </div>
                        <span className="text-sm text-gray-500 dark:text-gray-400">
                          {formatDate(ticket.createdAt)}
                        </span>
                        {!ticket.assignedTo && (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                            Unassigned
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === 'reports' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h2 className="text-lg font-medium text-gray-900 dark:text-white mb-4">System Reports</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => handleExport('tickets', 'ticket-report.pdf')}
                  disabled={exportLoading === 'tickets'}
                  className="btn btn-secondary flex items-center justify-center disabled:opacity-50"
                >
                  {exportLoading === 'tickets' ? (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export Ticket Report
                </button>
                <button
                  onClick={() => handleExport('users', 'user-report.xlsx')}
                  disabled={exportLoading === 'users'}
                  className="btn btn-secondary flex items-center justify-center disabled:opacity-50"
                >
                  {exportLoading === 'users' ? (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export User Report
                </button>
                <button
                  onClick={() => handleExport('performance', 'performance-report.xlsx')}
                  disabled={exportLoading === 'performance'}
                  className="btn btn-secondary flex items-center justify-center disabled:opacity-50"
                >
                  {exportLoading === 'performance' ? (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export Performance Report
                </button>
                <button
                  onClick={() => handleExport('sla', 'sla-report.xlsx')}
                  disabled={exportLoading === 'sla'}
                  className="btn btn-secondary flex items-center justify-center disabled:opacity-50"
                >
                  {exportLoading === 'sla' ? (
                    <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Export SLA Report
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;