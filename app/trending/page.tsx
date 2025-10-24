'use client'

import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import VideoCard from '@/components/VideoCard'
import axios from 'axios'

interface Video {
  _id: string
  title: string
  description: string
  thumbnailUrl: string
  uploader: {
    username: string
    avatar?: string
  }
  views: number
  createdAt: string
  isPaid?: boolean
}

export default function TrendingPage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

  useEffect(() => {
    fetchTrendingVideos()
  }, [])

  const fetchTrendingVideos = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/videos/trending`)
      setVideos(response.data.videos)
    } catch (error) {
      console.error('Error fetching trending videos:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-6">Trending</h1>
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
          </div>
        ) : videos.length > 0 ? (
          <div className="video-grid">
            {videos.map((video) => (
              <VideoCard key={video._id} video={video} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-xl text-secondary">No trending videos found</p>
          </div>
        )}
      </main>
    </div>
  )
}
