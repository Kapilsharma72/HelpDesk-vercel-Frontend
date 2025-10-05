import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { ticketsAPI } from '../services/api';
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
  MessageSquare,
  User,
  Calendar,
  Filter,
  Search,
  Edit3,
  Send,
  Eye,
  ArrowRight,
  RefreshCw,
  Target,
  Award,
  Zap,
  X
} from 'lucide-react';

const AgentDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    assigned: 0,
    inProgress: 0,
    resolved: 0,
    overdue: 0,
    todayResolved: 0,
    avgResolutionTime: 0,
    slaCompliance: 0
  });
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    search: ''
  });
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const fetchAgentData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch tickets assigned to this agent
      const allTicketsResponse = await ticketsAPI.getTickets({ limit: 1000 });
      const allTickets = allTicketsResponse.data.items;

      // Filter tickets assigned to this agent
      const assignedTickets = allTickets.filter(ticket => 
        ticket.assignedTo && ticket.assignedTo._id === user._id
      );

      // Calculate comprehensive stats
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todayResolved = assignedTickets.filter(t => {
        if (t.status !== 'resolved') return false;
        const resolvedDate = new Date(t.updatedAt);
        resolvedDate.setHours(0, 0, 0, 0);
        return resolvedDate.getTime() === today.getTime();
      }).length;

      // Calculate average resolution time
      const resolvedTickets = assignedTickets.filter(t => t.status === 'resolved');
      const totalResolutionTime = resolvedTickets.reduce((total, ticket) => {
        const created = new Date(ticket.createdAt);
        const resolved = new Date(ticket.updatedAt);
        return total + (resolved - created);
      }, 0);
      const avgResolutionTime = resolvedTickets.length > 0 
        ? Math.round(totalResolutionTime / resolvedTickets.length / (1000 * 60 * 60)) // hours
        : 0;

      // Calculate SLA compliance
      const totalResolved = resolvedTickets.length;
      const slaCompliant = resolvedTickets.filter(ticket => {
        const created = new Date(ticket.createdAt);
        const resolved = new Date(ticket.updatedAt);
        const resolutionTime = resolved - created;
        const slaTime = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
        return resolutionTime <= slaTime;
      }).length;
      const slaCompliance = totalResolved > 0 ? Math.round((slaCompliant / totalResolved) * 100) : 0;

      const stats = {
        assigned: assignedTickets.length,
        inProgress: assignedTickets.filter(t => t.status === 'in_progress').length,
        resolved: assignedTickets.filter(t => t.status === 'resolved').length,
        overdue: assignedTickets.filter(t => {
          if (t.status === 'resolved') return false;
          return new Date(t.slaDeadline) < new Date();
        }).length,
        todayResolved,
        avgResolutionTime,
        slaCompliance
      };

      setStats(stats);
      setTickets(assignedTickets);
    } catch (err) {
      console.error('Error fetching agent data:', err);
      setError('Failed to fetch agent data: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentData();
  }, []);

  const handleFilterChange = (key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleTicketClick = (ticket) => {
    setSelectedTicket(ticket);
    setShowTicketModal(true);
  };

  const handleStatusUpdate = async (ticketId, newStatus) => {
    setIsUpdatingStatus(true);
    try {
      await ticketsAPI.updateTicket(ticketId, {
        status: newStatus,
        version: selectedTicket?.version
      });
      
      // Refresh data
      await fetchAgentData();
      setShowTicketModal(false);
    } catch (err) {
      console.error('Error updating ticket status:', err);
      setError('Failed to update ticket status: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedTicket) return;

    setIsSubmittingComment(true);
    try {
      await ticketsAPI.addComment(selectedTicket._id, {
        content: newComment.trim()
      });
      
      setNewComment('');
      // Refresh data
      await fetchAgentData();
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Failed to add comment: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const filteredTickets = tickets.filter(ticket => {
    if (filters.status !== 'all' && ticket.status !== filters.status) return false;
    if (filters.priority !== 'all' && ticket.priority !== filters.priority) return false;
    if (filters.search && !ticket.title.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  });

  const getStatusIcon = (status) => {
    switch (status) {
      case 'open': return <Circle className="w-4 h-4" />;
      case 'in_progress': return <Play className="w-4 h-4" />;
      case 'resolved': return <CheckCircle className="w-4 h-4" />;
      default: return <Circle className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (status) {
      case 'open':
        return `${baseClasses} bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200`;
      case 'in_progress':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200`;
      case 'resolved':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200`;
    }
  };

  const getPriorityBadge = (priority) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium";
    switch (priority) {
      case 'low':
        return `${baseClasses} bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200`;
      case 'medium':
        return `${baseClasses} bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200`;
      case 'high':
        return `${baseClasses} bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200`;
      default:
        return `${baseClasses} bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200`;
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getSlaStatus = (ticket) => {
    if (ticket.status === 'resolved') return null;
    const now = new Date();
    const deadline = new Date(ticket.slaDeadline);
    const hoursLeft = Math.ceil((deadline - now) / (1000 * 60 * 60));
    
    if (hoursLeft < 0) {
      return <span className="text-red-600 dark:text-red-400 flex items-center"><AlertTriangle className="w-4 h-4 mr-1" />Overdue</span>;
    } else if (hoursLeft < 24) {
      return <span className="text-yellow-600 dark:text-yellow-400 flex items-center"><Clock className="w-4 h-4 mr-1" />Due Soon</span>;
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Agent Dashboard
          </h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            Manage your assigned tickets and track your performance
          </p>
        </div>

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Ticket className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Assigned Tickets</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.assigned}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Total assigned to you</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Play className="h-8 w-8 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">In Progress</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.inProgress}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Currently working on</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Resolved Today</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.todayResolved}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Completed today</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-8 w-8 text-red-600 dark:text-red-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Overdue</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.overdue}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Past SLA deadline</p>
              </div>
            </div>
          </div>
        </div>

        {/* Performance Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-8 w-8 text-purple-600 dark:text-purple-400" />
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
                <Target className="h-8 w-8 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Compliance</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.slaCompliance}%</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Within 24-hour SLA</p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Award className="h-8 w-8 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Resolved</p>
                <p className="text-2xl font-semibold text-gray-900 dark:text-white">{stats.resolved}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">All time resolved</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow mb-6">
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className="input"
                >
                  <option value="all">All Status</option>
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="resolved">Resolved</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  value={filters.priority}
                  onChange={(e) => handleFilterChange('priority', e.target.value)}
                  className="input"
                >
                  <option value="all">All Priority</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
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
                    placeholder="Search tickets..."
                    value={filters.search}
                    onChange={(e) => handleFilterChange('search', e.target.value)}
                    className="input pl-10"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tickets List */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-lg font-medium text-gray-900 dark:text-white">
              Assigned Tickets ({filteredTickets.length})
            </h2>
          </div>
          
          {error && (
            <div className="p-6">
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            </div>
          )}

          <div className="divide-y divide-gray-200 dark:divide-gray-700">
            {filteredTickets.length === 0 ? (
              <div className="p-6 text-center">
                <Ticket className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">No tickets found</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                  {filters.status !== 'all' || filters.priority !== 'all' || filters.search
                    ? 'Try adjusting your filters'
                    : 'You have no assigned tickets yet'
                  }
                </p>
              </div>
            ) : (
              filteredTickets.map((ticket) => (
                <div key={ticket._id} className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer" onClick={() => handleTicketClick(ticket)}>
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
                      <span className={getStatusBadge(ticket.status)}>
                        {ticket.status.replace('_', ' ')}
                      </span>
                      <span className={getPriorityBadge(ticket.priority)}>
                        {ticket.priority}
                      </span>
                      {getSlaStatus(ticket)}
                      <button className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center space-x-4">
                      <span className="flex items-center">
                        <User className="w-4 h-4 mr-1" />
                        {ticket.createdBy?.name || 'Unknown User'}
                      </span>
                      <span className="flex items-center">
                        <Calendar className="w-4 h-4 mr-1" />
                        {formatDate(ticket.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="flex items-center">
                        <MessageSquare className="w-4 h-4 mr-1" />
                        {ticket.comments?.length || 0} comments
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Ticket Detail Modal */}
        {showTicketModal && selectedTicket && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
              <div className="p-6">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    {selectedTicket.title}
                  </h2>
                  <button
                    onClick={() => setShowTicketModal(false)}
                    className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <div className="mb-6">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">Description</h3>
                      <p className="text-gray-600 dark:text-gray-400">{selectedTicket.description}</p>
                    </div>

                    <div className="mb-6">
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Comments</h3>
                      <div className="space-y-4 max-h-60 overflow-y-auto">
                        {selectedTicket.comments?.map((comment, index) => (
                          <div key={index} className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                              <span className="text-sm font-medium text-gray-900 dark:text-white">
                                {comment.author?.name || 'Unknown'}
                              </span>
                              <span className="text-xs text-gray-500 dark:text-gray-400">
                                {formatDate(comment.createdAt)}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 dark:text-gray-400">{comment.content}</p>
                          </div>
                        )) || (
                          <p className="text-gray-500 dark:text-gray-400 text-sm">No comments yet</p>
                        )}
                      </div>
                    </div>

                    <form onSubmit={handleAddComment} className="mb-6">
                      <div className="flex space-x-2">
                        <input
                          type="text"
                          value={newComment}
                          onChange={(e) => setNewComment(e.target.value)}
                          placeholder="Add a comment..."
                          className="flex-1 input"
                          disabled={isSubmittingComment}
                        />
                        <button
                          type="submit"
                          disabled={isSubmittingComment || !newComment.trim()}
                          className="btn btn-primary flex items-center"
                        >
                          {isSubmittingComment ? (
                            <RefreshCw className="w-4 h-4 animate-spin" />
                          ) : (
                            <Send className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="space-y-6">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Ticket Details</h3>
                      <div className="space-y-3">
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Status</span>
                          <div className="mt-1">
                            <span className={getStatusBadge(selectedTicket.status)}>
                              {selectedTicket.status.replace('_', ' ')}
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Priority</span>
                          <div className="mt-1">
                            <span className={getPriorityBadge(selectedTicket.priority)}>
                              {selectedTicket.priority}
                            </span>
                          </div>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Created By</span>
                          <p className="text-sm text-gray-900 dark:text-white">
                            {selectedTicket.createdBy?.name || 'Unknown User'}
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">Created</span>
                          <p className="text-sm text-gray-900 dark:text-white">
                            {formatDate(selectedTicket.createdAt)}
                          </p>
                        </div>
                        <div>
                          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">SLA Deadline</span>
                          <p className="text-sm text-gray-900 dark:text-white">
                            {formatDate(selectedTicket.slaDeadline)}
                          </p>
                          {getSlaStatus(selectedTicket)}
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">Actions</h3>
                      <div className="space-y-2">
                        {selectedTicket.status === 'open' && (
                          <button
                            onClick={() => handleStatusUpdate(selectedTicket._id, 'in_progress')}
                            disabled={isUpdatingStatus}
                            className="w-full btn btn-primary flex items-center justify-center"
                          >
                            {isUpdatingStatus ? (
                              <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                            ) : (
                              <Play className="w-4 h-4 mr-2" />
                            )}
                            Start Working
                          </button>
                        )}
                        {selectedTicket.status === 'in_progress' && (
                          <button
                            onClick={() => handleStatusUpdate(selectedTicket._id, 'resolved')}
                            disabled={isUpdatingStatus}
                            className="w-full btn btn-success flex items-center justify-center"
                          >
                            {isUpdatingStatus ? (
                              <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                            ) : (
                              <CheckCircle className="w-4 h-4 mr-2" />
                            )}
                            Mark Resolved
                          </button>
                        )}
                        {selectedTicket.status === 'resolved' && (
                          <button
                            onClick={() => handleStatusUpdate(selectedTicket._id, 'in_progress')}
                            disabled={isUpdatingStatus}
                            className="w-full btn btn-warning flex items-center justify-center"
                          >
                            {isUpdatingStatus ? (
                              <RefreshCw className="w-4 h-4 animate-spin mr-2" />
                            ) : (
                              <RefreshCw className="w-4 h-4 mr-2" />
                            )}
                            Reopen
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AgentDashboard;
