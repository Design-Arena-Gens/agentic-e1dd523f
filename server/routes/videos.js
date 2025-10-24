const express = require('express');
const multer = require('multer');
const Video = require('../models/Video');
const User = require('../models/User');
const { auth, checkPremium, checkAdmin } = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500MB
  fileFilter: (req, file, cb) => {
    if (file.fieldname === 'video') {
      if (file.mimetype.startsWith('video/')) {
        cb(null, true);
      } else {
        cb(new Error('Only video files are allowed'), false);
      }
    } else if (file.fieldname === 'thumbnail') {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'), false);
      }
    } else {
      cb(null, true);
    }
  }
});

// Get all videos (home page)
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    let query = {};

    if (search) {
      query.$text = { $search: search };
    }

    const videos = await Video.find(query)
      .populate('uploader', 'username avatar')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));

    const total = await Video.countDocuments(query);

    res.json({
      videos,
      totalPages: Math.ceil(total / limit),
      currentPage: parseInt(page)
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get trending videos
router.get('/trending', async (req, res) => {
  try {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const videos = await Video.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $addFields: {
          score: {
            $add: [
              { $multiply: ['$views', 1] },
              { $multiply: [{ $size: '$likes' }, 2] }
            ]
          }
        }
      },
      { $sort: { score: -1, views: -1 } },
      { $limit: 20 },
      {
        $lookup: {
          from: 'users',
          localField: 'uploader',
          foreignField: '_id',
          as: 'uploader'
        }
      },
      { $unwind: '$uploader' },
      {
        $project: {
          'uploader.password': 0,
          'uploader.email': 0
        }
      }
    ]);

    res.json({ videos });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single video
router.get('/:id', async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('uploader', 'username avatar')
      .populate('comments.user', 'username avatar');

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    // Check if video is paid and user has access
    if (video.isPaid) {
      const token = req.header('Authorization')?.replace('Bearer ', '');
      if (!token) {
        return res.status(403).json({
          error: 'Premium membership required',
          needsPremium: true,
          video: {
            _id: video._id,
            title: video.title,
            description: video.description,
            thumbnailUrl: video.thumbnailUrl,
            isPaid: video.isPaid,
            uploader: video.uploader
          }
        });
      }

      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(decoded.userId);

        if (!user || !user.isPremium) {
          return res.status(403).json({
            error: 'Premium membership required',
            needsPremium: true,
            video: {
              _id: video._id,
              title: video.title,
              description: video.description,
              thumbnailUrl: video.thumbnailUrl,
              isPaid: video.isPaid,
              uploader: video.uploader
            }
          });
        }
      } catch (err) {
        return res.status(403).json({
          error: 'Premium membership required',
          needsPremium: true,
          video: {
            _id: video._id,
            title: video.title,
            description: video.description,
            thumbnailUrl: video.thumbnailUrl,
            isPaid: video.isPaid,
            uploader: video.uploader
          }
        });
      }
    }

    // Increment views
    video.views += 1;
    await video.save();

    res.json({ video });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload video
router.post('/upload', auth, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]), async (req, res) => {
  try {
    const { title, description, tags } = req.body;

    if (!title || !req.files?.video) {
      return res.status(400).json({ error: 'Title and video file are required' });
    }

    const video = new Video({
      title,
      description,
      videoUrl: `/uploads/${req.files.video[0].filename}`,
      thumbnailUrl: req.files.thumbnail ? `/uploads/${req.files.thumbnail[0].filename}` : '',
      uploader: req.userId,
      tags: tags ? JSON.parse(tags) : []
    });

    await video.save();
    await video.populate('uploader', 'username avatar');

    res.status(201).json({ video });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Like video
router.post('/:id/like', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const likeIndex = video.likes.indexOf(req.userId);
    const dislikeIndex = video.dislikes.indexOf(req.userId);

    if (likeIndex > -1) {
      video.likes.splice(likeIndex, 1);
    } else {
      video.likes.push(req.userId);
      if (dislikeIndex > -1) {
        video.dislikes.splice(dislikeIndex, 1);
      }
    }

    await video.save();
    res.json({ likes: video.likes.length, dislikes: video.dislikes.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Dislike video
router.post('/:id/dislike', auth, async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    const dislikeIndex = video.dislikes.indexOf(req.userId);
    const likeIndex = video.likes.indexOf(req.userId);

    if (dislikeIndex > -1) {
      video.dislikes.splice(dislikeIndex, 1);
    } else {
      video.dislikes.push(req.userId);
      if (likeIndex > -1) {
        video.likes.splice(likeIndex, 1);
      }
    }

    await video.save();
    res.json({ likes: video.likes.length, dislikes: video.dislikes.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add comment
router.post('/:id/comments', auth, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Comment text is required' });
    }

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    video.comments.push({
      user: req.userId,
      text
    });

    await video.save();
    await video.populate('comments.user', 'username avatar');

    res.status(201).json({ comment: video.comments[video.comments.length - 1] });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark video as paid (admin only)
router.patch('/:id/paid', auth, checkAdmin, async (req, res) => {
  try {
    const { isPaid } = req.body;
    const video = await Video.findById(req.params.id);

    if (!video) {
      return res.status(404).json({ error: 'Video not found' });
    }

    video.isPaid = isPaid;
    await video.save();

    res.json({ video });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user's uploaded videos
router.get('/user/:userId', async (req, res) => {
  try {
    const videos = await Video.find({ uploader: req.params.userId })
      .populate('uploader', 'username avatar')
      .sort({ createdAt: -1 });

    res.json({ videos });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
