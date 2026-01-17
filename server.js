const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/blog_db';

// Middleware
app.use(express.json());
app.use(express.static('public'));

// Connect to MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => {
  console.log('✓ Connected to MongoDB');
})
.catch((err) => {
  console.error('✗ MongoDB connection error:', err.message);
  process.exit(1);
});

// Blog Schema
const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters long'],
    },
    body: {
      type: String,
      required: [true, 'Body is required'],
      minlength: [10, 'Body must be at least 10 characters long'],
    },
    author: {
      type: String,
      default: 'Anonymous',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Blog Model
const Blog = mongoose.model('Blog', blogSchema);

// ==================== CRUD ENDPOINTS ====================

// POST /blogs - Create a new blog post
app.post('/blogs', async (req, res) => {
  try {
    const { title, body, author } = req.body;

    // Validation
    if (!title || !body) {
      return res.status(400).json({
        success: false,
        message: 'Title and body are required',
        errors: {
          title: !title ? 'Title is required' : null,
          body: !body ? 'Body is required' : null,
        },
      });
    }

    const newBlog = new Blog({
      title,
      body,
      author: author || 'Anonymous',
    });

    const savedBlog = await newBlog.save();

    res.status(201).json({
      success: true,
      message: 'Blog post created successfully',
      data: savedBlog,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error creating blog post',
      error: error.message,
    });
  }
});

// GET /blogs - Retrieve all blog posts
app.get('/blogs', async (req, res) => {
  try {
    const { sortBy = '-createdAt', limit = 10, skip = 0 } = req.query;

    const blogs = await Blog.find()
      .sort(sortBy)
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Blog.countDocuments();

    res.status(200).json({
      success: true,
      message: 'Blog posts retrieved successfully',
      data: blogs,
      pagination: {
        total,
        limit: parseInt(limit),
        skip: parseInt(skip),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving blog posts',
      error: error.message,
    });
  }
});

// GET /blogs/:id - Retrieve a single blog post by ID
app.get('/blogs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blog post ID',
      });
    }

    const blog = await Blog.findById(id);

    if (!blog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Blog post retrieved successfully',
      data: blog,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving blog post',
      error: error.message,
    });
  }
});

// PUT /blogs/:id - Update a blog post by ID
app.put('/blogs/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, body, author } = req.body;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blog post ID',
      });
    }

    // Prepare update object (only include provided fields)
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (body !== undefined) updateData.body = body;
    if (author !== undefined) updateData.author = author;

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update',
      });
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedBlog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Blog post updated successfully',
      data: updatedBlog,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: 'Error updating blog post',
      error: error.message,
    });
  }
});

// DELETE /blogs/:id - Delete a blog post by ID
app.delete('/blogs/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid blog post ID',
      });
    }

    const deletedBlog = await Blog.findByIdAndDelete(id);

    if (!deletedBlog) {
      return res.status(404).json({
        success: false,
        message: 'Blog post not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Blog post deleted successfully',
      data: deletedBlog,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting blog post',
      error: error.message,
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is running',
    timestamp: new Date(),
  });
});

// 404 Not Found handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
    path: req.path,
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Start server

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  console.log('Press CTRL+C to stop the server');
});

module.exports = app;
