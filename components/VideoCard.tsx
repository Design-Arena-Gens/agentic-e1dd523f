'use client'

import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'

interface VideoCardProps {
  video: {
    _id: string
    title: string
    thumbnailUrl: string
    uploader: {
      username: string
      avatar?: string
    }
    views: number
    createdAt: string
    isPaid?: boolean
  }
}

export default function VideoCard({ video }: VideoCardProps) {
  return (
    <Link href={`/watch/${video._id}`} className="group">
      <div className="bg-card rounded-lg overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1">
        <div className="relative aspect-video bg-muted">
          {video.thumbnailUrl ? (
            <img
              src={video.thumbnailUrl}
              alt={video.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
              <svg
                className="w-16 h-16 text-white opacity-50"
                fill="currentColor"
                viewBox="0 0 20 20"
              >
                <path d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" />
              </svg>
            </div>
          )}
          {video.isPaid && (
            <div className="absolute top-2 right-2 bg-yellow-500 text-black px-2 py-1 rounded text-xs font-bold">
              PREMIUM
            </div>
          )}
        </div>
        <div className="p-4">
          <h3 className="font-semibold text-lg line-clamp-2 group-hover:text-primary transition">
            {video.title}
          </h3>
          <div className="flex items-center mt-2 text-sm text-secondary">
            <span>{video.uploader.username}</span>
          </div>
          <div className="flex items-center mt-1 text-sm text-secondary">
            <span>{video.views.toLocaleString()} views</span>
            <span className="mx-2">•</span>
            <span>{formatDistanceToNow(new Date(video.createdAt), { addSuffix: true })}</span>
          </div>
        </div>
      </div>
    </Link>
  )
}
