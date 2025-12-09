// services/commentService.js
import api from './api';

/**
 * Fetch comments for a given completionKey (e.g. "old_1")
 * Backend: GET /api/comments/video/:testament/:day
 */
export const fetchComments = async (completionKey) => {
  const [testament, day] = completionKey.split('_');

  const res = await api.get(`/api/comments/video/${testament}/${day}`);

  // Backend returns: { success, comments: [...] }
  return res.comments || [];
};

/**
 * Add a new comment or reply
 * Backend: POST /api/comments/video/:testament/:day
 * Body: { text, parentId? }
 */
export const addComment = async (completionKey, text, parentId = null) => {
  const [testament, day] = completionKey.split('_');

  const res = await api.post(`/api/comments/video/${testament}/${day}`, {
    text,
    parentId,
  });

  // Backend returns: { success, message, comment }
  return res.comment;
};

/**
 * Delete a comment by id
 * Backend: DELETE /api/comments/:id
 */
export const deleteComment = async (commentId) => {
  const res = await api.delete(`/api/comments/${commentId}`);
  return res;
};

/**
 * Toggle like on a comment
 * Backend: POST /api/comments/:id/like
 * Returns: { success, liked, likesCount }
 */
export const toggleLikeComment = async (commentId) => {
  const res = await api.post(`/api/comments/${commentId}/like`);
  return res;
};
