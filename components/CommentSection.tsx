'use client'

import { useState } from 'react'
import { useAuth } from '@/lib/AuthContext'
import api from '@/lib/api'
import { formatDistanceToNow } from 'date-fns'

interface Comment {
  _id: string
  user: {
    username: string
    avatar?: string
  }
  text: string
  createdAt: string
}

interface CommentSectionProps {
  videoId: string
  comments: Comment[]
}

export default function CommentSection({ videoId, comments: initialComments }: CommentSectionProps) {
  const { user, token } = useAuth()
  const [comments, setComments] = useState(initialComments)
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !token) return

    setLoading(true)
    try {
      const response = await api.post(`/api/videos/${videoId}/comments`, {
        text: newComment
      })
      setComments([response.data.comment, ...comments])
      setNewComment('')
    } catch (error) {
      console.error('Error posting comment:', error)
      alert('Failed to post comment')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mt-8">
      <h2 className="text-2xl font-bold mb-4">{comments.length} Comments</h2>

      {user && (
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex space-x-4">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold flex-shrink-0">
              {user.username[0].toUpperCase()}
            </div>
            <div className="flex-1">
              <textarea
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Add a comment..."
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary resize-none"
                rows={3}
              />
              <div className="flex justify-end mt-2 space-x-2">
                <button
                  type="button"
                  onClick={() => setNewComment('')}
                  className="px-4 py-2 hover:bg-muted rounded-lg transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newComment.trim() || loading}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Posting...' : 'Comment'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-6">
        {comments.map((comment) => (
          <div key={comment._id} className="flex space-x-4">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold flex-shrink-0">
              {comment.user.username[0].toUpperCase()}
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                <span className="font-semibold">{comment.user.username}</span>
                <span className="text-sm text-secondary">
                  {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
                </span>
              </div>
              <p className="text-foreground">{comment.text}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
