'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Navbar from '@/components/Navbar'
import VideoPlayer from '@/components/VideoPlayer'
import CommentSection from '@/components/CommentSection'
import VideoCard from '@/components/VideoCard'
import { useAuth } from '@/lib/AuthContext'
import api from '@/lib/api'
import axios from 'axios'

interface Video {
  _id: string
  title: string
  description: string
  videoUrl: string
  thumbnailUrl: string
  uploader: {
    _id: string
    username: string
    avatar?: string
  }
  views: number
  likes: any[]
  dislikes: any[]
  isPaid: boolean
  tags: string[]
  comments: any[]
  createdAt: string
}

export default function WatchPage() {
  const params = useParams()
  const router = useRouter()
  const { user, token } = useAuth()
  const [video, setVideo] = useState<Video | null>(null)
  const [relatedVideos, setRelatedVideos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [needsPremium, setNeedsPremium] = useState(false)
  const [liked, setLiked] = useState(false)
  const [disliked, setDisliked] = useState(false)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

  useEffect(() => {
    if (params?.id) {
      fetchVideo()
      fetchRelatedVideos()
    }
  }, [params?.id])

  const fetchVideo = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/videos/${params?.id}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      })
      setVideo(response.data.video)

      if (user && response.data.video) {
        setLiked(response.data.video.likes.includes(user.id))
        setDisliked(response.data.video.dislikes.includes(user.id))
      }
    } catch (error: any) {
      if (error.response?.data?.needsPremium) {
        setNeedsPremium(true)
        setVideo(error.response.data.video)
      } else {
        console.error('Error fetching video:', error)
      }
    } finally {
      setLoading(false)
    }
  }

  const fetchRelatedVideos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/videos?limit=4`)
      setRelatedVideos(response.data.videos)
    } catch (error) {
      console.error('Error fetching related videos:', error)
    }
  }

  const handleLike = async () => {
    if (!token) {
      router.push('/login')
      return
    }

    try {
      const response = await api.post(`/api/videos/${params?.id}/like`)
      setLiked(!liked)
      if (disliked) setDisliked(false)
      if (video) {
        setVideo({
          ...video,
          likes: Array(response.data.likes).fill(null),
          dislikes: Array(response.data.dislikes).fill(null)
        })
      }
    } catch (error) {
      console.error('Error liking video:', error)
    }
  }

  const handleDislike = async () => {
    if (!token) {
      router.push('/login')
      return
    }

    try {
      const response = await api.post(`/api/videos/${params?.id}/dislike`)
      setDisliked(!disliked)
      if (liked) setLiked(false)
      if (video) {
        setVideo({
          ...video,
          likes: Array(response.data.likes).fill(null),
          dislikes: Array(response.data.dislikes).fill(null)
        })
      }
    } catch (error) {
      console.error('Error disliking video:', error)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      </div>
    )
  }

  if (needsPremium) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-8">
          <div className="bg-card rounded-lg p-8 text-center">
            <div className="mb-4">
              <svg className="w-20 h-20 mx-auto text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" />
              </svg>
            </div>
            <h1 className="text-3xl font-bold mb-4">Premium Content</h1>
            <p className="text-xl text-secondary mb-6">
              This video requires a premium membership to watch
            </p>
            {video && (
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-2">{video.title}</h2>
                <p className="text-secondary">{video.description}</p>
              </div>
            )}
            <button
              onClick={() => router.push('/premium')}
              className="px-8 py-3 bg-yellow-500 text-black rounded-lg hover:bg-yellow-600 transition text-lg font-bold"
            >
              Upgrade to Premium
            </button>
          </div>
        </main>
      </div>
    )
  }

  if (!video) {
    return (
      <div className="min-h-screen">
        <Navbar />
        <main className="max-w-5xl mx-auto px-4 py-8">
          <p className="text-center text-xl">Video not found</p>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <VideoPlayer videoUrl={`${API_URL}${video.videoUrl}`} title={video.title} />

            <div className="mt-6">
              <h1 className="text-2xl font-bold mb-4">{video.title}</h1>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold">
                    {video.uploader.username[0].toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold">{video.uploader.username}</p>
                    <p className="text-sm text-secondary">{video.views.toLocaleString()} views</p>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleLike}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-full transition ${
                      liked ? 'bg-primary text-white' : 'bg-muted hover:bg-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                    </svg>
                    <span>{video.likes.length}</span>
                  </button>
                  <button
                    onClick={handleDislike}
                    className={`flex items-center space-x-2 px-4 py-2 rounded-full transition ${
                      disliked ? 'bg-primary text-white' : 'bg-muted hover:bg-gray-300 dark:hover:bg-gray-700'
                    }`}
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M18 9.5a1.5 1.5 0 11-3 0v-6a1.5 1.5 0 013 0v6zM14 9.667v-5.43a2 2 0 00-1.105-1.79l-.05-.025A4 4 0 0011.055 2H5.64a2 2 0 00-1.962 1.608l-1.2 6A2 2 0 004.44 12H8v4a2 2 0 002 2 1 1 0 001-1v-.667a4 4 0 01.8-2.4l1.4-1.866a4 4 0 00.8-2.4z" />
                    </svg>
                    <span>{video.dislikes.length}</span>
                  </button>
                </div>
              </div>

              <div className="bg-muted rounded-lg p-4">
                <p className="whitespace-pre-wrap">{video.description}</p>
                {video.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {video.tags.map((tag, index) => (
                      <span key={index} className="px-3 py-1 bg-primary/20 text-primary rounded-full text-sm">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <CommentSection videoId={video._id} comments={video.comments} />
            </div>
          </div>

          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold mb-4">Related Videos</h2>
            <div className="space-y-4">
              {relatedVideos.map((relatedVideo) => (
                <VideoCard key={relatedVideo._id} video={relatedVideo} />
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
