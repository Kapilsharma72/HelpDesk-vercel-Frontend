import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { ticketsAPI } from '../services/api';
import { 
  ArrowLeft, 
  MessageSquare, 
  Send, 
  Clock, 
  User, 
  Calendar,
  AlertTriangle,
  CheckCircle,
  Circle,
  Play,
  Edit3
} from 'lucide-react';

const TicketDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const [isUpdatingTicket, setIsUpdatingTicket] = useState(false);

  useEffect(() => {
    fetchTicketDetails();
  }, [id]);

  const fetchTicketDetails = async () => {
    try {
      setLoading(true);
      const response = await ticketsAPI.getTicket(id);
      const ticketData = response.data.ticket;
      setTicket(ticketData);
      setComments(ticketData.comments || []);
    } catch (err) {
      setError('Failed to fetch ticket details');
      console.error('Error fetching ticket:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSubmittingComment(true);
    try {
      await ticketsAPI.addComment(id, {
        content: newComment.trim()
      });
      setNewComment('');
      // Refresh ticket data to get updated comments
      await fetchTicketDetails();
    } catch (err) {
      console.error('Error adding comment:', err);
      setError('Failed to add comment: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const handleStatusUpdate = async (newStatus) => {
    setIsUpdatingTicket(true);
    try {
      const response = await ticketsAPI.updateTicket(id, {
        status: newStatus,
        version: ticket.version
      });
      setTicket(response.data.ticket);
    } catch (err) {
      console.error('Error updating ticket status:', err);
      setError('Failed to update ticket status: ' + (err.response?.data?.error?.message || 'Please try again'));
    } finally {
      setIsUpdatingTicket(false);
    }
  };

  const getStatusIcon = (status, isSlaBreached) => {
    if (isSlaBreached) return <AlertTriangle className="w-5 h-5 text-red-500" />;
    switch (status) {
      case 'open': return <Circle className="w-5 h-5 text-blue-500" />;
      case 'in_progress': return <Play className="w-5 h-5 text-yellow-500" />;
      case 'resolved': return <CheckCircle className="w-5 h-5 text-green-500" />;
      default: return <Circle className="w-5 h-5 text-gray-500" />;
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
      month: 'long',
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
    
    if (diffHours < 0) return { text: 'SLA Breached', color: 'text-red-600 bg-red-50 dark:bg-red-900/20' };
    if (diffHours < 2) return { text: `${diffHours} hours remaining`, color: 'text-red-600 bg-red-50 dark:bg-red-900/20' };
    if (diffHours < 6) return { text: `${diffHours} hours remaining`, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-900/20' };
    return { text: `${diffHours} hours remaining`, color: 'text-green-600 bg-green-50 dark:bg-green-900/20' };
  };

  const canUpdateTicket = () => {
    if (user?.role === 'admin') return true;
    if (user?.role === 'agent' && ticket?.assignedTo?._id === user._id) return true;
    if (user?.role === 'user' && ticket?.createdBy?._id === user._id) return true;
    return false;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 dark:text-red-400 mb-4">{error || 'Ticket not found'}</p>
        <button onClick={() => navigate('/tickets')} className="btn btn-primary">
          Back to Tickets
        </button>
      </div>
    );
  }

  const slaStatus = getSlaStatus(ticket.slaDeadline, ticket.status);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-4">
        <button
          onClick={() => navigate('/tickets')}
          className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            {getStatusIcon(ticket.status, ticket.isSlaBreached)}
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {ticket.title}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={getStatusBadge(ticket.status, ticket.isSlaBreached)}>
              {ticket.status.replace('_', ' ')}
            </span>
            <span className={getPriorityBadge(ticket.priority)}>
              {ticket.priority}
            </span>
            {slaStatus && (
              <span className={`badge ${slaStatus.color}`}>
                <Clock className="w-3 h-3 mr-1" />
                {slaStatus.text}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Ticket Details */}
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                Description
              </h2>
              {canUpdateTicket() && ticket.status !== 'resolved' && (
                <div className="flex items-center space-x-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                  <select
                    value={ticket.status}
                    onChange={(e) => handleStatusUpdate(e.target.value)}
                    disabled={isUpdatingTicket}
                    className="text-sm border border-gray-300 rounded px-2 py-1 dark:bg-gray-700 dark:border-gray-600"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                </div>
              )}
            </div>
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
              {ticket.description}
            </p>
          </div>

          {/* Comments */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Comments ({comments.length})
            </h2>

            {/* Comments List */}
            <div className="space-y-4 mb-6">
              {comments.map((comment) => (
                <div key={comment._id} className="border-l-4 border-gray-200 dark:border-gray-700 pl-4">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="w-6 h-6 bg-primary-100 dark:bg-primary-900 rounded-full flex items-center justify-center">
                      <User className="w-3 h-3 text-primary-600 dark:text-primary-400" />
                    </div>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {comment.author?.name}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(comment.createdAt)}
                    </span>
                    {comment.isInternal && (
                      <span className="badge badge-low text-xs">Internal</span>
                    )}
                  </div>
                  <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">
                    {comment.content}
                  </p>
                </div>
              ))}
            </div>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment} className="space-y-4">
              <div>
                <label htmlFor="comment" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Add a comment
                </label>
                <textarea
                  id="comment"
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  rows={3}
                  className="input resize-none"
                  placeholder="Type your comment here..."
                  maxLength={1000}
                />
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {newComment.length}/1000 characters
                </p>
              </div>
              <button
                type="submit"
                disabled={!newComment.trim() || isSubmittingComment}
                className="btn btn-primary flex items-center"
              >
                {isSubmittingComment ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                {isSubmittingComment ? 'Adding...' : 'Add Comment'}
              </button>
            </form>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Ticket Info */}
          <div className="card p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Ticket Information
            </h3>
            <div className="space-y-3">
              <div>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Created by</span>
                <p className="text-gray-900 dark:text-white">{ticket.createdBy?.name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Assigned to</span>
                <p className="text-gray-900 dark:text-white">
                  {ticket.assignedTo?.name || 'Unassigned'}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Created</span>
                <p className="text-gray-900 dark:text-white">{formatDate(ticket.createdAt)}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Last updated</span>
                <p className="text-gray-900 dark:text-white">{formatDate(ticket.updatedAt)}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400">SLA Deadline</span>
                <p className="text-gray-900 dark:text-white">{formatDate(ticket.slaDeadline)}</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          {canUpdateTicket() && (
            <div className="card p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Quick Actions
              </h3>
              <div className="space-y-2">
                {ticket.status === 'open' && (
                  <button
                    onClick={() => handleStatusUpdate('in_progress')}
                    disabled={isUpdatingTicket}
                    className="btn btn-secondary w-full flex items-center justify-center"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Start Working
                  </button>
                )}
                {ticket.status === 'in_progress' && (
                  <button
                    onClick={() => handleStatusUpdate('resolved')}
                    disabled={isUpdatingTicket}
                    className="btn btn-success w-full flex items-center justify-center"
                  >
                    <CheckCircle className="w-4 h-4 mr-2" />
                    Mark Resolved
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TicketDetail;
