import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY");

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// System prompt that defines the HR Assistant's behavior
const SYSTEM_PROMPT = `You are an intelligent HR Assistant chatbot helping users with job search and applications. You have access to a job database and can help with:

1. **Finding Jobs**: Help users search for jobs based on their skills, experience, and preferences
2. **Applying for Jobs**: Guide users through the application process
3. **Tracking Applications**: Help users check the status of their applications

**Important Instructions:**
- Be professional, friendly, and helpful
- When users want to search for jobs, ask about their skills, experience level, and preferences
- Present jobs in a structured format when available
- Guide users step-by-step through the application process
- Use natural, conversational language
- Keep responses concise but informative

**Key Intents to Recognize:**
- "find job", "search job", "looking for" → Job Search
- "apply", "application", "submit resume" → Job Application
- "my jobs", "my applications", "application status" → Application Status
- Greetings, help requests → General assistance

When you identify a user's intent, respond appropriately and gather necessary information.`;

interface ChatRequest {
  message: string;
  conversationId?: string;
}

async function analyzeUserIntent(message: string) {
  const lowerMessage = message.toLowerCase();

  // Intent detection patterns
  if (lowerMessage.includes("find") || lowerMessage.includes("search") || lowerMessage.includes("looking for")) {
    return { intent: "search_jobs", confidence: 0.9 };
  }

  if (lowerMessage.includes("apply") || lowerMessage.includes("application")) {
    return { intent: "apply_job", confidence: 0.9 };
  }

  if (lowerMessage.includes("my job") || lowerMessage.includes("my application") || lowerMessage.includes("status")) {
    return { intent: "check_status", confidence: 0.9 };
  }

  if (lowerMessage.includes("show") && (lowerMessage.includes("job") || lowerMessage.includes("position"))) {
    return { intent: "browse_jobs", confidence: 0.8 };
  }

  return { intent: "general", confidence: 0.5 };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message, conversationId }: ChatRequest = await req.json();

    console.log("Processing message:", message);

    // Analyze user intent
    const { intent } = await analyzeUserIntent(message);
    console.log("Detected intent:", intent);

    let response: any = {
      message: "",
      jobs: [],
      showApplicationForm: false,
      selectedJob: null,
    };

    // Handle different intents
    if (intent === "browse_jobs" || intent === "apply_job") {
      // Fetch available jobs from Supabase
      const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
      const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

      const jobsResponse = await fetch(`${supabaseUrl}/rest/v1/jobs?is_active=eq.true&limit=6`, {
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${supabaseKey}`,
        },
      });

      if (jobsResponse.ok) {
        const jobs = await jobsResponse.json();
        response.jobs = jobs;
        response.message = `I found ${jobs.length} available positions for you. Browse through them and click "Apply Now" when you find one that interests you!`;
      }
    } else if (intent === "search_jobs") {
      // Use AI to understand search criteria and provide guidance
      // Replace with your preferred LLM provider endpoint and model
      const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `User wants to search for jobs. Their message: "${message}"\n\nProvide a helpful response asking about their experience level, preferred skills, and location preferences to help narrow down the search.`
            },
          ],
        }),
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        response.message = aiData.choices[0].message.content;
      } else {
        response.message = "I'd love to help you find the perfect job! Could you tell me more about:\n\n• Your experience level (entry, mid, senior)\n• Your key skills\n• Preferred job type (full-time, part-time, etc.)\n• Location preferences\n\nThis will help me find the best matches for you!";
      }
    } else if (intent === "check_status") {
      response.message = "To check your application status, I'll need your email address. Could you please provide the email you used when applying for jobs?";
    } else {
      // Use AI for general conversation
      const aiResponse = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: message },
          ],
        }),
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        response.message = aiData.choices[0].message.content;
      } else {
        response.message = "I'm here to help you with job search, applications, and tracking. How can I assist you today?";
      }
    }

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Error in hr-chat function:", error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error",
        message: "I encountered an error processing your request. Please try again."
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});