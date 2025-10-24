'use client'

import { useEffect, useState, Suspense } from 'react'
import Navbar from '@/components/Navbar'
import VideoCard from '@/components/VideoCard'
import axios from 'axios'
import { useSearchParams } from 'next/navigation'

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

function HomeContent() {
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const search = searchParams?.get('search')

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

  useEffect(() => {
    fetchVideos()
  }, [search])

  const fetchVideos = async () => {
    try {
      const url = search
        ? `${API_URL}/api/videos?search=${encodeURIComponent(search)}`
        : `${API_URL}/api/videos`
      const response = await axios.get(url)
      setVideos(response.data.videos)
    } catch (error) {
      console.error('Error fetching videos:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 py-8">
        {search && (
          <h1 className="text-3xl font-bold mb-6">
            Search results for &quot;{search}&quot;
          </h1>
        )}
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
            <p className="text-xl text-secondary">No videos found</p>
          </div>
        )}
      </main>
    </div>
  )
}

export default function Home() {
  return (
    <Suspense fallback={
      <div className="min-h-screen">
        <Navbar />
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
        </div>
      </div>
    }>
      <HomeContent />
    </Suspense>
  )
}
