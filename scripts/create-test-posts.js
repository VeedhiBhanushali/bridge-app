// Script to create test posts for development and testing purposes
const admin = require('firebase-admin');
const serviceAccount = require('../firebase-key.json');

// Initialize Firebase Admin with service account
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();
const postsRef = db.collection('posts');

/**
 * Creates a test post in Firestore
 */
async function createTestPost(postData) {
  try {
    // Add server timestamp
    const data = {
      ...postData,
      timestamp: admin.firestore.Timestamp.now(),
      likes: postData.likes || [],
      comments: postData.comments || []
    };
    
    const docRef = await postsRef.add(data);
    console.log(`✅ Created test post with ID: ${docRef.id}`);
    
    // Update the document with its ID
    await docRef.update({ id: docRef.id });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating test post:', error);
    throw error;
  }
}

/**
 * Main function to create multiple test posts
 */
async function createTestPosts() {
  try {
    console.log('Starting test post creation...');
    
    // Test post 1: Computer Science post
    await createTestPost({
      authorId: "test_author_1",
      authorName: "Test CS Professor",
      title: "Computer Science Career Paths in 2023",
      content: "Looking to start a career in Computer Science? Here are the top 5 paths to consider in 2023: AI/ML Engineering, Cybersecurity, Full-stack Development, Data Science, and DevOps.",
      category: "General",
      imageUrl: "https://firebasestorage.googleapis.com/v0/b/bridge-app-d3a59.appspot.com/o/posts%2Fcomputer-science.jpg?alt=media"
    });
    
    // Test post 2: Student housing post
    await createTestPost({
      authorId: "test_author_2",
      authorName: "Campus Guide",
      title: "Finding the Perfect Student Housing Near SJSU",
      content: "Housing can make or break your university experience. Here are some tips for finding affordable and convenient housing options near San Jose State University campus.",
      category: "SJSU",
      imageUrl: "https://firebasestorage.googleapis.com/v0/b/bridge-app-d3a59.appspot.com/o/posts%2Fstudent-housing.jpg?alt=media"
    });
    
    // Test post 3: International student post with likes
    const post3 = await createTestPost({
      authorId: "test_author_3",
      authorName: "International Student Advisor",
      title: "Introduction: New to the United States",
      content: "As an international student arriving in the US for the first time, there are many cultural differences and challenges you might face. Here's a comprehensive guide to help you adjust.",
      category: "Introduce Yourself",
      likes: Array.from({ length: 25 }, (_, i) => `test_user_${i + 1}`)
    });
    
    // Test post 4: Engineering post with likes and comments
    const post4 = await createTestPost({
      authorId: "test_author_4",
      authorName: "Engineering Faculty",
      title: "Latest Trends in Mechanical Engineering",
      content: "The field of Mechanical Engineering is evolving rapidly with new technologies. Learn about the latest trends including sustainable design, robotics integration, and advanced materials.",
      category: "General",
      likes: Array.from({ length: 8 }, (_, i) => `test_user_${i + 1}`),
      comments: Array.from({ length: 5 }, (_, i) => ({
        id: `test_comment_${i + 1}`,
        text: `This is really helpful information for engineering students! Comment ${i + 1}`,
        authorId: `test_user_${i + 1}`,
        authorName: `Test User ${i + 1}`,
        timestamp: admin.firestore.Timestamp.now()
      }))
    });
    
    // Test post 5: Trending post with image
    await createTestPost({
      authorId: "test_author_5",
      authorName: "Campus Events Team",
      title: "Upcoming Tech Conference at SJSU",
      content: "Don't miss out on the biggest tech conference of the year happening at SJSU next month. Industry leaders from Google, Apple, and Meta will be presenting on the latest technology trends.",
      category: "SJSU",
      likes: Array.from({ length: 15 }, (_, i) => `test_user_${i + 10}`),
      imageUrl: "https://firebasestorage.googleapis.com/v0/b/bridge-app-d3a59.appspot.com/o/posts%2Ftech-conference.jpg?alt=media"
    });
    
    // Test post 6: General advice with no likes yet
    await createTestPost({
      authorId: "test_author_6",
      authorName: "Academic Advisor",
      title: "Time Management Tips for Students",
      content: "Balancing academics, work, and social life can be challenging. Here are some effective time management strategies to help you stay on top of your schedule and reduce stress.",
      category: "General"
    });
    
    console.log('✅ All test posts created successfully!');
  } catch (error) {
    console.error('Error in createTestPosts:', error);
  } finally {
    // Terminate the Firebase app when done
    await admin.app().delete();
    console.log('Firebase app terminated');
  }
}

// Execute the main function
createTestPosts(); 