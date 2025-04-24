import { UserProfile } from '@/types/profile';
import { TIMELINE_TASKS } from '@/lib/timeline-data';

/**
 * Generate a smart suggestion prompt for Bri based on user's profile and incomplete tasks
 * @param userProfile The user's profile information
 * @returns A personalized suggestion prompt
 */
export const getBriPrompt = (userProfile: UserProfile | null): string => {
  if (!userProfile) {
    return "I noticed you're getting started with Bridge! I'm Bri, your AI assistant, and I'm here to help with your journey. What can I help you with today?";
  }

  // Check if user has ADMITTED stage profile completion data
  const admittedTasks = TIMELINE_TASKS.ADMITTED;
  const userCompletionData = userProfile.profileCompletion?.ADMITTED || {};
  
  // Find the first incomplete task
  const incompleteTask = admittedTasks.find(task => {
    const userTaskData = userCompletionData[task.id];
    return !userTaskData || !userTaskData.completed;
  });

  if (incompleteTask) {
    // Return a custom prompt based on the specific incomplete task
    switch (incompleteTask.id) {
      case 'admit-1':
        return `I noticed you're looking for housing. San Jose has many great options near campus! Would you like me to share some tips on finding affordable housing in the area?`;
      
      case 'admit-2':
        return `Finding the right roommate can make your transition much smoother. Would you like some advice on how to connect with potential roommates and what questions to ask them?`;
      
      case 'admit-3':
        return `Have you booked your flight to the US yet? The best deals are usually available 2-3 months before your travel date. Can I help you with travel planning?`;
      
      case 'admit-4':
        return `Don't forget to pay your SEVIS fee before your visa interview! It's an essential step. Would you like me to explain the process?`;
      
      case 'admit-5':
        return `Preparing for your F-1 visa interview? I can help you with common questions and documentation you'll need to have ready.`;
      
      case 'admit-6':
        return `Joining the Bridge Discord community is a great way to connect with fellow students. Have you joined yet? It's a great place to ask questions and make friends!`;
      
      case 'admit-7':
        return `Have you checked your university's vaccination requirements? Most US schools require specific immunizations before arrival. I can help you understand what you need.`;
      
      case 'admit-8':
        return `Setting up a bank account in the US will make managing your finances much easier. Would you like some recommendations for student-friendly banks?`;
      
      case 'admit-9':
        return `Keeping your important documents organized is crucial. Have you created a folder with your I-20, visa, and other essential paperwork? I can help you create a checklist.`;
      
      case 'admit-10':
        return `University orientation is coming up! It's a great opportunity to learn about campus resources and meet other students. Would you like some tips to make the most of it?`;
      
      default:
        return `I see you're working on your admitted student checklist. How can I help you with completing your next steps?`;
    }
  }
  
  // If all tasks are completed, return a celebratory message
  return "Congratulations on completing all your admitted student tasks! You're all set for your adventure in the US. Is there anything else I can help you prepare for your journey?";
}; 
 