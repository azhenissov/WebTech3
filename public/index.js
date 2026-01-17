const API_URL = 'http://localhost:3000/blogs';
const HEALTH_CHECK_URL = 'http://localhost:3000/api/health';

// Alert function
function showAlert(message, type = 'info') {
  const alertDiv = document.getElementById('alert');
  alertDiv.innerHTML = `<div class="alert alert-${type}">${message}</div>`;
  setTimeout(() => {
    alertDiv.innerHTML = '';
  }, 5000);
}

// Check server status
async function checkServerStatus() {
  try {
    const response = await fetch(HEALTH_CHECK_URL);
    return response.ok;
  } catch (error) {
    showAlert('⚠️ Server not responding. Make sure the server is running.', 'error');
    return false;
  }
}

// Create Blog Post
async function createBlog(event) {
  event.preventDefault();

  const title = document.getElementById('title').value.trim();
  const body = document.getElementById('body').value.trim();
  const author = document.getElementById('author').value.trim() || 'Anonymous';

  if (!title || !body) {
    showAlert('Please fill in all required fields', 'error');
    return;
  }

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, body, author }),
    });

    const data = await response.json();

    if (response.ok) {
      showAlert(`✓ Blog post created! (ID: ${data.data._id})`, 'success');
      document.getElementById('blogForm').reset();
      loadBlogs();
    } else {
      showAlert(`✗ Error: ${data.message}`, 'error');
    }
  } catch (error) {
    showAlert(`✗ Error: ${error.message}`, 'error');
  }
}

// Load all blogs
async function loadBlogs() {
  const limit = document.getElementById('limitInput').value || 10;
  const blogsList = document.getElementById('blogsList');
  blogsList.innerHTML = '<div class="loading"><div class="spinner"></div>Loading...</div>';

  try {
    const response = await fetch(`${API_URL}?limit=${limit}`);
    const data = await response.json();

    if (data.success && data.data.length > 0) {
      let html = '';
      data.data.forEach((blog) => {
        const createdDate = new Date(blog.createdAt).toLocaleDateString();
        html += `
          <div class="blog-item">
            <h3>${escapeHtml(blog.title)}</h3>
            <p>${escapeHtml(blog.body.substring(0, 150))}${blog.body.length > 150 ? '...' : ''}</p>
            <div class="blog-meta">
              <span>👤 ${escapeHtml(blog.author)}</span>
              <span>📅 ${createdDate}</span>
              <span>🔑 ${blog._id}</span>
            </div>
            <div class="blog-actions">
              <button class="btn-success" onclick="viewFullBlog('${blog._id}')">View</button>
              <button onclick="copyToUpdateForm('${blog._id}', '${escapeHtml(blog.title).replace(/'/g, "&#39;")}', '${escapeHtml(blog.body).replace(/'/g, "&#39;")}', '${escapeHtml(blog.author).replace(/'/g, "&#39;")}')">Edit</button>
              <button class="btn-danger" onclick="deleteBlog('${blog._id}')">Delete</button>
            </div>
          </div>
        `;
      });
      blogsList.innerHTML = html;
    } else {
      blogsList.innerHTML = '<div class="empty-state"><p>No blog posts found</p></div>';
    }
  } catch (error) {
    blogsList.innerHTML = `<div class="alert alert-error">✗ Error: ${error.message}</div>`;
  }
}

// View Full Blog
function viewFullBlog(id) {
  document.getElementById('searchId').value = id;
  searchBlog();
}

// Search Blog
async function searchBlog() {
  const id = document.getElementById('searchId').value.trim();

  if (!id) {
    showAlert('Please enter a blog ID', 'error');
    return;
  }

  const resultDiv = document.getElementById('searchResult');
  resultDiv.innerHTML = '<div class="loading"><div class="spinner"></div>Searching...</div>';

  try {
    const response = await fetch(`${API_URL}/${id}`);
    const data = await response.json();

    if (response.ok) {
      const blog = data.data;
      const createdDate = new Date(blog.createdAt).toLocaleString();

      resultDiv.innerHTML = `
        <div class="blog-item" style="background: #e7f3ff; border-color: #667eea;">
          <h3>${escapeHtml(blog.title)}</h3>
          <p style="margin-top: 10px;">${escapeHtml(blog.body)}</p>
          <div class="blog-meta" style="margin-top: 15px;">
            <span>👤 ${escapeHtml(blog.author)}</span>
            <span>📅 ${createdDate}</span>
          </div>
          <div class="blog-actions" style="margin-top: 15px;">
            <button onclick="copyToUpdateForm('${blog._id}', '${escapeHtml(blog.title).replace(/'/g, "&#39;")}', '${escapeHtml(blog.body).replace(/'/g, "&#39;")}', '${escapeHtml(blog.author).replace(/'/g, "&#39;")}')">Edit</button>
            <button class="btn-danger" onclick="deleteBlog('${blog._id}')">Delete</button>
          </div>
        </div>
      `;
    } else {
      resultDiv.innerHTML = `<div class="alert alert-error">✗ ${data.message}</div>`;
    }
  } catch (error) {
    resultDiv.innerHTML = `<div class="alert alert-error">✗ Error: ${error.message}</div>`;
  }
}

// Copy to Update Form
function copyToUpdateForm(id, title, body, author) {
  document.getElementById('updateId').value = id;
  document.getElementById('updateTitle').value = title;
  document.getElementById('updateBody').value = body;
  document.getElementById('updateAuthor').value = author;
  showAlert('Form pre-filled. Make changes and click Update.', 'info');
}

// Update Blog
async function updateBlog() {
  const id = document.getElementById('updateId').value.trim();
  const title = document.getElementById('updateTitle').value.trim();
  const body = document.getElementById('updateBody').value.trim();
  const author = document.getElementById('updateAuthor').value.trim();

  if (!id) {
    showAlert('Please enter a blog ID', 'error');
    return;
  }

  if (!title && !body && !author) {
    showAlert('Please enter at least one field to update', 'error');
    return;
  }

  const updateData = {};
  if (title) updateData.title = title;
  if (body) updateData.body = body;
  if (author) updateData.author = author;

  try {
    const response = await fetch(`${API_URL}/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updateData),
    });

    const data = await response.json();

    if (response.ok) {
      showAlert('✓ Blog post updated!', 'success');
      clearUpdateForm();
      loadBlogs();
    } else {
      showAlert(`✗ Error: ${data.message}`, 'error');
    }
  } catch (error) {
    showAlert(`✗ Error: ${error.message}`, 'error');
  }
}

// Delete Blog
async function deleteBlog(id) {
  if (!confirm('Delete this post?')) return;

  try {
    const response = await fetch(`${API_URL}/${id}`, { method: 'DELETE' });
    const data = await response.json();

    if (response.ok) {
      showAlert('✓ Blog post deleted!', 'success');
      loadBlogs();
      document.getElementById('searchResult').innerHTML = '';
    } else {
      showAlert(`✗ Error: ${data.message}`, 'error');
    }
  } catch (error) {
    showAlert(`✗ Error: ${error.message}`, 'error');
  }
}

// Clear functions
function clearSearchResult() {
  document.getElementById('searchResult').innerHTML = '';
  document.getElementById('searchId').value = '';
}

function clearUpdateForm() {
  document.getElementById('updateId').value = '';
  document.getElementById('updateTitle').value = '';
  document.getElementById('updateBody').value = '';
  document.getElementById('updateAuthor').value = '';
}

function clearBlogsList() {
  document.getElementById('blogsList').innerHTML = '';
}

// Escape HTML to prevent XSS
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  const isServerRunning = await checkServerStatus();
  if (isServerRunning) {
    loadBlogs();
  }
});
