import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ticketsAPI } from '../services/api';
import { 
  Plus, 
  Search, 
  Filter, 
  Clock, 
  AlertTriangle,
  CheckCircle,
  Circle,
  Play,
  User,
  Calendar
} from 'lucide-react';

const Tickets = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    q: '',
    status: '',
    priority: '',
    breached: '',
    limit: 10,
    offset: 0
  });
  const [pagination, setPagination] = useState({
    total: 0,
    next_offset: null
  });

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await ticketsAPI.getTickets(filters);
      setTickets(response.data.items);
      setPagination({
        total: response.data.total,
        next_offset: response.data.next_offset
      });
    } catch (err) {
      console.error('Error fetching tickets:', err);
      setError('Failed to fetch tickets: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [filters]);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      offset: 0 // Reset offset when filters change
    }));
  };

  const loadMore = () => {
    if (pagination.next_offset) {
      setFilters(prev => ({
        ...prev,
        offset: pagination.next_offset
      }));
    }
  };

  const getStatusIcon = (status, isSlaBreached) => {
    if (isSlaBreached) return <AlertTriangle className="w-4 h-4 text-red-500" />;
    switch (status) {
      case 'open': return <Circle className="w-4 h-4 text-blue-500" />;
      case 'in_progress': return <Play className="w-4 h-4 text-yellow-500" />;
      case 'resolved': return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Circle className="w-4 h-4 text-gray-500" />;
    }
  };

  const getStatusBadge = (status, isSlaBreached) => {
    if (isSlaBreached) return 'badge badge-breached';
    switch (status) {
      case 'open': return 'badge badge-open';
      case 'in_progress': return 'badge badge-in-progress';
      case 'resolved': return 'badge badge-resolved';
      default: return 'badge';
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
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSlaStatus = (slaDeadline, status) => {
    if (status === 'resolved') return null;
    const now = new Date();
    const deadline = new Date(slaDeadline);
    const diffHours = Math.ceil((deadline - now) / (1000 * 60 * 60));
    
    if (diffHours < 0) return { text: 'Breached', color: 'text-red-600' };
    if (diffHours < 2) return { text: `${diffHours}h left`, color: 'text-red-600' };
    if (diffHours < 6) return { text: `${diffHours}h left`, color: 'text-yellow-600' };
    return { text: `${diffHours}h left`, color: 'text-green-600' };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Support Tickets
          </h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            Manage and track support requests
          </p>
        </div>
        <Link
          to="/tickets/new"
          className="btn btn-primary flex items-center mt-4 sm:mt-0"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Ticket
        </Link>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search tickets..."
                value={filters.q}
                onChange={(e) => handleFilterChange('q', e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <select
              value={filters.status}
              onChange={(e) => handleFilterChange('status', e.target.value)}
              className="input"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Priority
            </label>
            <select
              value={filters.priority}
              onChange={(e) => handleFilterChange('priority', e.target.value)}
              className="input"
            >
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              SLA Status
            </label>
            <select
              value={filters.breached}
              onChange={(e) => handleFilterChange('breached', e.target.value)}
              className="input"
            >
              <option value="">All Tickets</option>
              <option value="true">SLA Breached</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tickets List */}
      <div className="card">
        {loading ? (
          <div className="p-8 text-center">
            <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">Loading tickets...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <p className="text-red-600 dark:text-red-400">{error}</p>
            <button onClick={fetchTickets} className="btn btn-primary mt-4">
              Try Again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-8 text-center">
            <p className="text-gray-600 dark:text-gray-400">No tickets found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {tickets.map((ticket) => {
              const slaStatus = getSlaStatus(ticket.slaDeadline, ticket.status);
              return (
                <Link
                  key={ticket._id}
                  to={`/tickets/${ticket._id}`}
                  className="block p-6 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-2">
                        {getStatusIcon(ticket.status, ticket.isSlaBreached)}
                        <h3 className="text-lg font-medium text-gray-900 dark:text-white truncate">
                          {ticket.title}
                        </h3>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-3 line-clamp-2">
                        {ticket.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                        <span className={getStatusBadge(ticket.status, ticket.isSlaBreached)}>
                          {ticket.status.replace('_', ' ')}
                        </span>
                        <span className={getPriorityBadge(ticket.priority)}>
                          {ticket.priority}
                        </span>
                        {slaStatus && (
                          <span className={`flex items-center ${slaStatus.color}`}>
                            <Clock className="w-3 h-3 mr-1" />
                            {slaStatus.text}
                          </span>
                        )}
                        <span className="flex items-center">
                          <User className="w-3 h-3 mr-1" />
                          {ticket.createdBy?.name}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="w-3 h-3 mr-1" />
                          {formatDate(ticket.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* Load More */}
        {pagination.next_offset && (
          <div className="p-4 border-t border-gray-200 dark:border-gray-700 text-center">
            <button
              onClick={loadMore}
              className="btn btn-secondary"
              disabled={loading}
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Tickets;
