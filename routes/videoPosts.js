const express = require('express');
const router = express.Router();
const VideoPost = require('../models/VideoPost');
const Activity = require('../models/Activity');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/videos/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'video-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('video/')) {
    cb(null, true);
  } else {
    cb(new Error('Only video files are allowed!'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024
  },
  fileFilter: fileFilter
});

router.post('/', auth, upload.single('video'), async (req, res) => {
  try {
    const { title, description, category, tags, isPublic } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: 'Video file is required' });
    }

    const videoPost = new VideoPost({
      userId: req.user.id,
      title,
      description,
      videoUrl: req.file.path,
      category: category || 'trading',
      tags: tags ? tags.split(',').map(tag => tag.trim()) : [],
      isPublic: isPublic !== 'false'
    });

    await videoPost.save();
    await videoPost.populate('userId', 'name profilePicture');

    const activity = new Activity({
      userId: req.user.id,
      type: 'video_upload',
      title: 'Video Uploaded',
      description: `Uploaded video: ${title}`,
      metadata: {
        videoId: videoPost._id,
        postTitle: title
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent')
    });
    await activity.save();

    res.json({
      message: 'Video uploaded successfully',
      videoPost
    });
  } catch (error) {
    console.error('Video upload error:', error);
    res.status(500).json({ message: 'Video upload failed' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const { category, page = 1, limit = 10 } = req.query;
    
    let query = { isPublic: true };
    if (category && category !== 'all') {
      query.category = category;
    }

    const videoPosts = await VideoPost.find(query)
      .populate('userId', 'name profilePicture')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await VideoPost.countDocuments(query);

    res.json({
      videoPosts,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (error) {
    console.error('Get videos error:', error);
    res.status(500).json({ message: 'Error fetching videos' });
  }
});

router.get('/my-videos', auth, async (req, res) => {
  try {
    const videoPosts = await VideoPost.find({ userId: req.user.id })
      .populate('userId', 'name profilePicture')
      .sort({ createdAt: -1 });

    res.json(videoPosts);
  } catch (error) {
    console.error('Get my videos error:', error);
    res.status(500).json({ message: 'Error fetching your videos' });
  }
});

router.post('/:id/like', auth, async (req, res) => {
  try {
    const videoPost = await VideoPost.findById(req.params.id);
    
    if (!videoPost) {
      return res.status(404).json({ message: 'Video post not found' });
    }

    const hasLiked = videoPost.likes.includes(req.user.id);
    
    if (hasLiked) {
      videoPost.likes = videoPost.likes.filter(
        like => like.toString() !== req.user.id
      );
    } else {
      videoPost.likes.push(req.user.id);
      
      const activity = new Activity({
        userId: req.user.id,
        type: 'video_like',
        title: 'Video Liked',
        description: `Liked video: ${videoPost.title}`,
        metadata: {
          videoId: videoPost._id,
          postTitle: videoPost.title
        }
      });
      await activity.save();
    }

    await videoPost.save();
    res.json({ 
      message: hasLiked ? 'Video unliked' : 'Video liked',
      likes: videoPost.likes.length 
    });
  } catch (error) {
    console.error('Like video error:', error);
    res.status(500).json({ message: 'Error updating like' });
  }
});

router.post('/:id/comment', auth, async (req, res) => {
  try {
    const { text } = req.body;
    const videoPost = await VideoPost.findById(req.params.id);
    
    if (!videoPost) {
      return res.status(404).json({ message: 'Video post not found' });
    }

    videoPost.comments.push({
      userId: req.user.id,
      text
    });

    await videoPost.save();
    await videoPost.populate('comments.userId', 'name profilePicture');

    const activity = new Activity({
      userId: req.user.id,
      type: 'comment',
      title: 'Video Comment',
      description: `Commented on video: ${videoPost.title}`,
      metadata: {
        videoId: videoPost._id,
        postTitle: videoPost.title
      }
    });
    await activity.save();

    res.json({ 
      message: 'Comment added successfully',
      comments: videoPost.comments 
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ message: 'Error adding comment' });
  }
});

router.post('/:id/view', auth, async (req, res) => {
  try {
    await VideoPost.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    res.json({ message: 'View counted' });
  } catch (error) {
    console.error('View count error:', error);
    res.status(500).json({ message: 'Error counting view' });
  }
});

module.exports = router;
