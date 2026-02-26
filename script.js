console.log("script.js connected ✅");

// Part 1: Understanding Promises (required example)
function simplePromise() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      resolve("Promise completed!");
    }, 1000);
  });
}

// Part 2: Fetch functions

// Task A
function fetchUserProfile(userId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const user = {
        id: userId,
        name: "Asha Patel",
        email: "asha.patel@example.com",
        username: "ashaP"
      };
      resolve(user);
    }, 1000);
  });
}

// Task B
function fetchUserPosts(userId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const posts = [
        { postId: 1, userId: userId, title: "My First Post", content: "This is my first post content." },
        { postId: 2, userId: userId, title: "Async/Await is Clean", content: "Async code can be readable and structured." },
        { postId: 3, userId: userId, title: "Parallel Fetching Wins", content: "Promise.all() can speed things up a lot." }
      ];
      resolve(posts);
    }, 1500);
  });
}

// Task C + Task F (random failure 30%)
function fetchPostComments(postId) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (Math.random() < 0.3) {
        reject(new Error("Failed to fetch comments"));
        return;
      }

      const comments = [
        { commentId: 1, postId: postId, username: "devGirl", comment: "Nice post!" },
        { commentId: 2, postId: postId, username: "codeKing", comment: "This makes async much clearer." },
        { commentId: 3, postId: postId, username: "debugger", comment: "Good example — thanks for sharing." }
      ];

      const count = Math.random() < 0.5 ? 2 : 3;
      resolve(comments.slice(0, count));
    }, 2000);
  });
}

// Part 3: Sequential vs Parallel

// Task D
async function fetchDataSequentially(userId) {
  console.log("Starting sequential fetch...");
  const startTime = Date.now();

  try {
    const user = await fetchUserProfile(userId);
    console.log("User profile retrieved");

    const posts = await fetchUserPosts(userId);
    console.log("Posts retrieved");

    const postsWithComments = [];
    for (const post of posts) {
      const comments = await fetchPostComments(post.postId);
      console.log(`Comments retrieved for post ${post.postId}`);
      postsWithComments.push({ ...post, comments });
    }

    const endTime = Date.now();
    console.log(`Sequential fetch took ${endTime - startTime}ms`);

    return { user, posts: postsWithComments, timingMs: endTime - startTime, mode: "sequential" };
  } catch (error) {
    console.error("Error in sequential fetch:", error.message);
    throw error;
  }
}

// Task E
async function fetchDataInParallel(userId) {
  console.log("Starting parallel fetch...");
  const startTime = Date.now();

  try {
    const [user, posts] = await Promise.all([
      fetchUserProfile(userId),
      fetchUserPosts(userId)
    ]);

    console.log("User and posts retrieved simultaneously");

    const commentsArrays = await Promise.all(
      posts.map((post) => fetchPostComments(post.postId))
    );

    const postsWithComments = posts.map((post, i) => ({
      ...post,
      comments: commentsArrays[i]
    }));

    const endTime = Date.now();
    console.log(`Parallel fetch took ${endTime - startTime}ms`);

    return { user, posts: postsWithComments, timingMs: endTime - startTime, mode: "parallel" };
  } catch (error) {
    console.error("Error in parallel fetch:", error.message);
    throw error;
  }
}

// Part 4: Error handling (Task G)
// Returns partial data; does not crash the page.
async function fetchDataWithErrorHandling(userId, mode) {
  const startTime = Date.now();
  const result = { user: null, posts: [], errors: [], timingMs: 0, mode };

  try {
    if (mode === "sequential") {
      console.log("Starting sequential fetch (error-handling) ...");

      try {
        result.user = await fetchUserProfile(userId);
        console.log("User profile retrieved");
      } catch (e) {
        result.errors.push(`User profile error: ${e.message}`);
      }

      let posts = [];
      try {
        posts = await fetchUserPosts(userId);
        console.log("Posts retrieved");
      } catch (e) {
        result.errors.push(`Posts error: ${e.message}`);
      }

      for (const post of posts) {
        try {
          const comments = await fetchPostComments(post.postId);
          console.log(`Comments retrieved for post ${post.postId}`);
          result.posts.push({ ...post, comments });
        } catch (e) {
          result.errors.push(`Comments error for post ${post.postId}: ${e.message}`);
          result.posts.push({ ...post, comments: [] });
        }
      }
    } else {
      console.log("Starting parallel fetch (error-handling) ...");

      const userPromise = fetchUserProfile(userId).catch((e) => {
        result.errors.push(`User profile error: ${e.message}`);
        return null;
      });

      const postsPromise = fetchUserPosts(userId).catch((e) => {
        result.errors.push(`Posts error: ${e.message}`);
        return [];
      });

      const [user, posts] = await Promise.all([userPromise, postsPromise]);
      result.user = user;

      console.log("User and posts retrieved (with independent handling)");

      const commentPromises = posts.map((post) =>
        fetchPostComments(post.postId)
          .then((comments) => ({ postId: post.postId, comments }))
          .catch((e) => {
            result.errors.push(`Comments error for post ${post.postId}: ${e.message}`);
            return { postId: post.postId, comments: [] };
          })
      );

      const commentResults = await Promise.all(commentPromises);

      result.posts = posts.map((post) => {
        const match = commentResults.find((c) => c.postId === post.postId);
        return { ...post, comments: match ? match.comments : [] };
      });
    }

    result.timingMs = Date.now() - startTime;
    return result;
  } catch (error) {
    result.errors.push(`Unexpected error: ${error.message}`);
    result.timingMs = Date.now() - startTime;
    return result;
  }
}

// Part 5: Master function (Task H)
async function getUserContent(userId) {
  console.log("=== Fetching all user content ===");

  try {
    const user = await fetchUserProfile(userId);
    console.log("Step 1: User profile retrieved -", user.name);

    const posts = await fetchUserPosts(userId);
    console.log("Step 2: Posts retrieved -", posts.length);

    const commentsPerPost = await Promise.all(
      posts.map((p) =>
        fetchPostComments(p.postId)
          .then((comments) => ({ postId: p.postId, comments }))
          .catch(() => ({ postId: p.postId, comments: [] }))
      )
    );

    console.log("Step 3: Comments retrieved");

    const postsWithComments = posts.map((post) => {
      const match = commentsPerPost.find((c) => c.postId === post.postId);
      return { ...post, comments: match ? match.comments : [] };
    });

    const allContent = { user, posts: postsWithComments };
    return allContent;
  } catch (error) {
    console.error("Failed to fetch user content:", error.message);
    throw error;
  }
}

// Part 6: Display in HTML (Task I + J)
function setLoading(container, msg) {
  container.innerHTML = `<div class="loading"><strong>Loading...</strong> ${msg}</div>`;
}

function displayResults(data, container) {
  container.innerHTML = "";

  if (data.errors && data.errors.length > 0) {
    const err = document.createElement("div");
    err.className = "error";
    err.innerHTML = `<strong>Some items failed to load:</strong><br><small>${data.errors.join("<br>")}</small>`;
    container.appendChild(err);
  }

  const header = document.createElement("div");
  header.className = "card";
  header.innerHTML = data.user
    ? `
      <div><strong>User:</strong> ${data.user.name} (@${data.user.username})</div>
      <div><strong>Email:</strong> ${data.user.email}</div>
      <div><strong>Mode:</strong> ${data.mode}</div>
      <div><strong>Timing:</strong> ${data.timingMs} ms</div>
    `
    : `
      <div><strong>User:</strong> <em>Not available</em></div>
      <div><strong>Mode:</strong> ${data.mode}</div>
      <div><strong>Timing:</strong> ${data.timingMs} ms</div>
    `;
  container.appendChild(header);

  if (!data.posts || data.posts.length === 0) {
    const empty = document.createElement("div");
    empty.className = "card";
    empty.innerHTML = "<strong>No posts to display.</strong>";
    container.appendChild(empty);
    return;
  }

  data.posts.forEach((post) => {
    const card = document.createElement("div");
    card.className = "card";

    const comments = post.comments || [];
    const commentsHtml = comments.length
      ? `<ul>${comments.map((c) => `<li><strong>${c.username}:</strong> ${c.comment}</li>`).join("")}</ul>`
      : `<em>No comments available (may have failed).</em>`;

    card.innerHTML = `
      <h3>${post.title}</h3>
      <p>${post.content}</p>
      <div><small>Post ID: ${post.postId} | User ID: ${post.userId}</small></div>
      <div><strong>Comments:</strong></div>
      ${commentsHtml}
    `;
    container.appendChild(card);
  });
}

// Button wiring uses the error-handling version (so it never "crashes")
const output = document.getElementById("output");

document.getElementById("sequentialBtn").addEventListener("click", async () => {
  setLoading(output, "Running sequential fetch...");
  const data = await fetchDataWithErrorHandling(101, "sequential");
  displayResults(data, output);
});

document.getElementById("parallelBtn").addEventListener("click", async () => {
  setLoading(output, "Running parallel fetch...");
  const data = await fetchDataWithErrorHandling(101, "parallel");
  displayResults(data, output);
});