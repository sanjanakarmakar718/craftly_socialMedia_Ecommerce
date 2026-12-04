/**
 * Craftly API Service
 * Handles HTTP requests to Django REST Framework backend.
 * Covers: Auth, Profiles, Posts, Likes, Saved Posts, Comments, Following
 */


const API_ROOT = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/accounts';

const API_BASE_URL = API_ROOT;
const POSTS_API_URL = API_ROOT.replace('/api/accounts', '/api/posts');
const PRODUCTS_API_URL = API_ROOT.replace('/api/accounts', '/api/products');
const CART_API_URL = API_ROOT.replace('/api/accounts', '/api/cart');
const ORDERS_API_URL = API_ROOT.replace('/api/accounts', '/api/orders');


// ─── Auth Storage ─────────────────────────────────────────────────────────────

export const authStorage = {
  getToken: () => localStorage.getItem('craftly_token'),
  getUser: () => {
    const raw = localStorage.getItem('craftly_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  saveAuth: (token, user) => {
    localStorage.setItem('craftly_token', token);
    localStorage.setItem('craftly_user', JSON.stringify(user));
  },
  updateStoredUser: (updatedUser) => {
    localStorage.setItem('craftly_user', JSON.stringify(updatedUser));
  },
  clearAuth: () => {
    localStorage.removeItem('craftly_token');
    localStorage.removeItem('craftly_user');
  }
};

// ─── Helper: build headers with optional auth ────────────────────────────────

function authHeaders(includeContentType = true) {
  const token = authStorage.getToken();
  const headers = {};
  if (token) headers['Authorization'] = `Token ${token}`;
  if (includeContentType) headers['Content-Type'] = 'application/json';
  return headers;
}

// ─── Auth APIs ────────────────────────────────────────────────────────────────

/**
 * Register a new user (Artist or Customer)
 */
export async function registerUser(userData) {
  try {
    const response = await fetch(`${API_BASE_URL}/register/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: {
        success: false,
        message: 'Unable to connect to Craftly server. Please ensure the Django backend is running.',
      },
    };
  }
}

/**
 * Login user with username/email and password
 */
export async function loginUser(credentials) {
  try {
    const response = await fetch(`${API_BASE_URL}/login/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      data: {
        success: false,
        message: 'Unable to connect to Craftly server. Please ensure the Django backend is running.',
      },
    };
  }
}

/**
 * Logout current user and invalidate token
 */
export async function logoutUser() {
  const token = authStorage.getToken();
  if (token) {
    try {
      await fetch(`${API_BASE_URL}/logout/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`,
        },
      });
    } catch (e) {
      console.warn('Logout API request error, proceeding with local clearance:', e);
    }
  }
  authStorage.clearAuth();
  return { success: true };
}

// ─── Profile APIs ─────────────────────────────────────────────────────────────

/**
 * Get profile data (either own profile or public profile by username)
 */
export async function getProfile(username = null) {
  const headers = {};
  const token = authStorage.getToken();
  if (token) headers['Authorization'] = `Token ${token}`;

  const endpoint = username
    ? `${API_BASE_URL}/profile/?username=${encodeURIComponent(username)}`
    : `${API_BASE_URL}/profile/`;

  try {
    const response = await fetch(endpoint, { method: 'GET', headers });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false, status: 0,
      data: { success: false, message: 'Unable to fetch profile from Craftly server.' },
    };
  }
}

/**
 * Update current user's profile details (full_name, bio, location)
 */
export async function updateProfile(profileData) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to edit your profile.' } };
  }
  try {
    const response = await fetch(`${API_BASE_URL}/profile/`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Token ${token}` },
      body: JSON.stringify(profileData),
    });
    const data = await response.json();
    if (response.ok && data.user) authStorage.updateStoredUser(data.user);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false, status: 0,
      data: { success: false, message: 'Unable to update profile on Craftly server.' },
    };
  }
}

/**
 * Upload or replace profile picture
 */
export async function uploadProfilePicture(file) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to upload a profile picture.' } };
  }
  const formData = new FormData();
  formData.append('profile_picture', file);
  try {
    const response = await fetch(`${API_BASE_URL}/profile/picture/`, {
      method: 'POST',
      headers: { 'Authorization': `Token ${token}` },
      body: formData,
    });
    const data = await response.json();
    if (response.ok && data.user) authStorage.updateStoredUser(data.user);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false, status: 0,
      data: { success: false, message: 'Unable to upload profile picture to Craftly server.' },
    };
  }
}

/**
 * Delete profile picture and revert to default avatar
 */
export async function deleteProfilePicture() {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to remove your profile picture.' } };
  }
  try {
    const response = await fetch(`${API_BASE_URL}/profile/picture/`, {
      method: 'DELETE',
      headers: { 'Authorization': `Token ${token}` },
    });
    const data = await response.json();
    if (response.ok && data.user) authStorage.updateStoredUser(data.user);
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return {
      ok: false, status: 0,
      data: { success: false, message: 'Unable to remove profile picture on Craftly server.' },
    };
  }
}

// ─── Posts APIs ────────────────────────────────────────────────────────────────

/**
 * Get a paginated list of all posts
 * @param {number} page - Page number (default 1)
 */
export async function getPosts(page = 1) {
  try {
    const response = await fetch(`${POSTS_API_URL}/?page=${page}`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch posts.' } };
  }
}

/**
 * Create a new craft post (Artist only)
 * @param {FormData} formData - Must include 'image' and optional 'caption'
 */
export async function createPost(formData) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to create a post.' } };
  }
  try {
    const response = await fetch(`${POSTS_API_URL}/`, {
      method: 'POST',
      headers: { 'Authorization': `Token ${token}` },
      body: formData,
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to create post.' } };
  }
}

/**
 * Get detailed information about a single post
 * @param {number} postId - Post ID
 */
export async function getPostDetail(postId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch post details.' } };
  }
}

/**
 * Update a post's caption (Owner only)
 * @param {number} postId - Post ID
 * @param {object} updateData - { caption: 'new caption' }
 */
export async function updatePost(postId, updateData) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify(updateData),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to update post.' } };
  }
}

/**
 * Delete a post (Owner only)
 * @param {number} postId - Post ID
 */
export async function deletePost(postId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/`, {
      method: 'DELETE',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to delete post.' } };
  }
}

/**
 * Get all creations by a specific artist (Creations Gallery)
 * @param {string} username - Artist's username
 */
export async function getUserCreations(username) {
  try {
    const response = await fetch(`${POSTS_API_URL}/user/${encodeURIComponent(username)}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch creations.' } };
  }
}

/**
 * Get the social feed (posts from followed artists)
 * @param {number} page - Page number
 */
export async function getFeed(page = 1) {
  try {
    const response = await fetch(`${POSTS_API_URL}/feed/?page=${page}`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch feed.' } };
  }
}

/**
 * Get the public explore page with optional search
 * @param {string} search - Optional search query
 * @param {number} page - Page number
 */
export async function getExplore(search = '', page = 1) {
  const params = new URLSearchParams({ page });
  if (search.trim()) params.set('search', search.trim());
  try {
    const response = await fetch(`${POSTS_API_URL}/explore/?${params}`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch explore page.' } };
  }
}

// ─── Likes API ────────────────────────────────────────────────────────────────

/**
 * Toggle like/unlike on a post
 * @param {number} postId - Post ID
 */
export async function toggleLike(postId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/like/`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to like/unlike post.' } };
  }
}

/**
 * Toggle saving or unsaving a post
 * @param {number} postId - Post ID
 */
export async function toggleSavedPost(postId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/save/`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to save/unsave post.' } };
  }
}

/**
 * Get the authenticated user's saved posts
 * @param {number} page - Page number
 */
export async function getSavedPosts(page = 1) {
  try {
    const response = await fetch(`${POSTS_API_URL}/saved/?page=${page}`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch saved posts.' } };
  }
}

// ─── Comments APIs ────────────────────────────────────────────────────────────

/**
 * Get comments on a post
 * @param {number} postId - Post ID
 */
export async function getComments(postId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/comments/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch comments.' } };
  }
}

/**
 * Add a comment to a post
 * @param {number} postId - Post ID
 * @param {string} text - Comment text
 */
export async function addComment(postId, text) {
  try {
    const response = await fetch(`${POSTS_API_URL}/${postId}/comments/`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ text }),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to add comment.' } };
  }
}

/**
 * Delete own comment
 * @param {number} commentId - Comment ID
 */
export async function deleteComment(commentId) {
  try {
    const response = await fetch(`${POSTS_API_URL}/comments/${commentId}/`, {
      method: 'DELETE',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to delete comment.' } };
  }
}

// ─── Following APIs ───────────────────────────────────────────────────────────

/**
 * Toggle follow/unfollow on an artist
 * @param {string} username - Artist's username
 */
export async function toggleFollow(username) {
  try {
    const response = await fetch(`${POSTS_API_URL}/follow/${encodeURIComponent(username)}/`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to follow/unfollow artist.' } };
  }
}

/**
 * Get list of artists the current user is following
 */
export async function getFollowingList() {
  try {
    const response = await fetch(`${POSTS_API_URL}/following/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to fetch following list.' } };
  }
}

// ─── Handmade Products APIs ──────────────────────────────────────────────────

export async function getProducts(page = 1, category = '', search = '') {
  const params = new URLSearchParams({ page });
  if (category) params.set('category', category);
  if (search.trim()) params.set('search', search.trim());

  try {
    const response = await fetch(`${PRODUCTS_API_URL}/?${params}`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load marketplace products.' } };
  }
}

export async function getProduct(productId) {
  try {
    const response = await fetch(`${PRODUCTS_API_URL}/${productId}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load product details.' } };
  }
}

export async function createProduct(formData) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to add a product.' } };
  }
  try {
    const response = await fetch(`${PRODUCTS_API_URL}/`, {
      method: 'POST',
      headers: { Authorization: `Token ${token}` },
      body: formData,
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to add product.' } };
  }
}

export async function updateProduct(productId, formData) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to edit a product.' } };
  }
  try {
    const response = await fetch(`${PRODUCTS_API_URL}/${productId}/`, {
      method: 'PATCH',
      headers: { Authorization: `Token ${token}` },
      body: formData,
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to update product.' } };
  }
}

export async function deleteProduct(productId) {
  const token = authStorage.getToken();
  if (!token) {
    return { ok: false, status: 401, data: { success: false, message: 'Please log in to delete a product.' } };
  }
  try {
    const response = await fetch(`${PRODUCTS_API_URL}/${productId}/`, {
      method: 'DELETE',
      headers: { Authorization: `Token ${token}` },
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to delete product.' } };
  }
}

// ─── Customer Cart and Orders APIs ───────────────────────────────────────────

export async function getCart() {
  try {
    const response = await fetch(`${CART_API_URL}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load your cart.' } };
  }
}

export async function addCartItem(productId, quantity = 1) {
  try {
    const response = await fetch(`${CART_API_URL}/items/`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ product_id: productId, quantity }),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to add this product to your cart.' } };
  }
}

export async function updateCartItem(itemId, quantity) {
  try {
    const response = await fetch(`${CART_API_URL}/items/${itemId}/`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ quantity }),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to update your cart.' } };
  }
}

export async function removeCartItem(itemId) {
  try {
    const response = await fetch(`${CART_API_URL}/items/${itemId}/`, {
      method: 'DELETE',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to remove this product from your cart.' } };
  }
}

export async function placeOrder(deliveryDetails) {
  try {
    const response = await fetch(`${ORDERS_API_URL}/checkout/`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(deliveryDetails),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to place your order.' } };
  }
}

export async function getOrders() {
  try {
    const response = await fetch(`${ORDERS_API_URL}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load your orders.' } };
  }
}

export async function getOrder(orderId) {
  try {
    const response = await fetch(`${ORDERS_API_URL}/${orderId}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load this order.' } };
  }
}

export async function cancelOrder(orderId) {
  try {
    const response = await fetch(`${ORDERS_API_URL}/${orderId}/cancel/`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to cancel this order.' } };
  }
}

export async function getArtistOrders() {
  try {
    const response = await fetch(`${ORDERS_API_URL}/artist/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load your artist orders.' } };
  }
}

export async function getArtistOrder(orderId) {
  try {
    const response = await fetch(`${ORDERS_API_URL}/artist/${orderId}/`, {
      method: 'GET',
      headers: authHeaders(false),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to load this order.' } };
  }
}

export async function updateArtistOrderItemStatus(itemId, itemStatus) {
  try {
    const response = await fetch(`${ORDERS_API_URL}/artist/items/${itemId}/`, {
      method: 'PATCH',
      headers: authHeaders(),
      body: JSON.stringify({ status: itemStatus }),
    });
    const data = await response.json();
    return { ok: response.ok, status: response.status, data };
  } catch (error) {
    return { ok: false, status: 0, data: { success: false, message: 'Unable to update this order item.' } };
  }
}
