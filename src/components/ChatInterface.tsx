import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Briefcase, Search, FileText, Bot } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { JobCard } from "./JobCard";
import { ApplicationForm } from "./ApplicationForm";

interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  jobs?: any[];
  showApplicationForm?: boolean;
  selectedJob?: any;
}

export const ChatInterface = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "👋 Hello! I'm your HR Assistant. I can help you with:\n\n🔍 **Find a Job** - Search for positions matching your skills\n📝 **Apply for Jobs** - Browse and apply to open positions\n📋 **My Jobs** - Check your application status\n\nHow can I assist you today?",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const createConversation = async () => {
    const { data, error } = await supabase
      .from("chat_conversations")
      .insert({})
      .select()
      .single();

    if (error) {
      console.error("Error creating conversation:", error);
      return null;
    }

    return data.id;
  };

  const saveMessage = async (conversationId: string, role: string, content: string) => {
    await supabase.from("chat_messages").insert({
      conversation_id: conversationId,
      role,
      content,
    });
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setIsLoading(true);

    // Create conversation if needed
    let convId = conversationId;
    if (!convId) {
      convId = await createConversation();
      if (convId) {
        setConversationId(convId);
      }
    }

    // Add user message
    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      content: userMessage,
    };
    setMessages((prev) => [...prev, userMsg]);

    if (convId) {
      await saveMessage(convId, "user", userMessage);
    }

    try {
      // Call AI chat function
      const { data, error } = await supabase.functions.invoke("hr-chat", {
        body: {
          message: userMessage,
          conversationId: convId,
        },
      });

      if (error) throw error;

      // Add assistant response
      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.message,
        jobs: data.jobs,
        showApplicationForm: data.showApplicationForm,
        selectedJob: data.selectedJob,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (convId) {
        await saveMessage(convId, "assistant", data.message);
      }
    } catch (error: any) {
      console.error("Chat error:", error);
      toast.error("Failed to process your request. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action: string) => {
    setInput(action);
  };

  const handleApply = (job: any) => {
    const applyMessage: Message = {
      id: Date.now().toString(),
      role: "assistant",
      content: `Great! Let's complete your application for **${job.title}** at ${job.company}.`,
      showApplicationForm: true,
      selectedJob: job,
    };
    setMessages((prev) => [...prev, applyMessage]);
  };

  const handleApplicationSubmit = () => {
    const successMessage: Message = {
      id: Date.now().toString(),
      role: "assistant",
      content: "✅ Your application has been submitted successfully! We'll review it and get back to you soon. Is there anything else I can help you with?",
    };
    setMessages((prev) => [...prev, successMessage]);
  };

  return (
    <div className="flex h-screen flex-col bg-gradient-subtle">
      {/* Header */}
      <div className="border-b bg-card shadow-soft">
        <div className="container mx-auto flex items-center gap-3 px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary">
            <Bot className="h-6 w-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">HR Assistant</h1>
            <p className="text-sm text-muted-foreground">Your career companion</p>
          </div>
        </div>
      </div>

      {/* Chat Messages */}
      <ScrollArea className="flex-1 px-4" ref={scrollRef}>
        <div className="container mx-auto max-w-4xl space-y-4 py-6">
          {messages.map((message, index) => (
            <div
              key={message.id}
              className={`animate-slide-up ${
                message.role === "user" ? "flex justify-end" : "flex justify-start"
              }`}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              {message.role === "assistant" && (
                <div className="mr-2 mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-primary">
                  <Bot className="h-5 w-5 text-primary-foreground" />
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-soft ${
                  message.role === "user"
                    ? "bg-gradient-primary text-primary-foreground"
                    : "bg-card text-card-foreground"
                }`}
              >
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
                
                {message.jobs && message.jobs.length > 0 && (
                  <div className="mt-4 space-y-3">
                    {message.jobs.map((job) => (
                      <JobCard key={job.id} job={job} onApply={handleApply} />
                    ))}
                  </div>
                )}

                {message.showApplicationForm && message.selectedJob && (
                  <div className="mt-4">
                    <ApplicationForm
                      job={message.selectedJob}
                      onSubmit={handleApplicationSubmit}
                    />
                  </div>
                )}
              </div>
            </div>
          ))}
          
          {isLoading && (
            <div className="flex animate-slide-up justify-start">
              <div className="mr-2 mt-1 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-primary">
                <Bot className="h-5 w-5 text-primary-foreground" />
              </div>
              <Card className="max-w-[80%] px-4 py-3 shadow-soft">
                <div className="flex space-x-2">
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: "0ms" }} />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: "150ms" }} />
                  <div className="h-2 w-2 animate-bounce rounded-full bg-primary" style={{ animationDelay: "300ms" }} />
                </div>
              </Card>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Quick Actions */}
      <div className="border-t bg-card/50 backdrop-blur-sm">
        <div className="container mx-auto max-w-4xl px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleQuickAction("I want to find a job")}
              className="gap-2 transition-all hover:scale-105 hover:border-primary hover:bg-accent"
            >
              <Search className="h-4 w-4" />
              Find a Job
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleQuickAction("Show me available jobs")}
              className="gap-2 transition-all hover:scale-105 hover:border-primary hover:bg-accent"
            >
              <Briefcase className="h-4 w-4" />
              Browse Jobs
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleQuickAction("Show my applications")}
              className="gap-2 transition-all hover:scale-105 hover:border-primary hover:bg-accent"
            >
              <FileText className="h-4 w-4" />
              My Applications
            </Button>
          </div>
        </div>
      </div>

      {/* Input Area */}
      <div className="border-t bg-card shadow-[0_-4px_12px_-4px_rgba(0,0,0,0.05)]">
        <div className="container mx-auto max-w-4xl px-4 py-4">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
              placeholder="Type your message..."
              disabled={isLoading}
              className="flex-1 border-2 transition-all focus:border-primary"
            />
            <Button
              onClick={handleSendMessage}
              disabled={!input.trim() || isLoading}
              className="bg-gradient-primary px-6 shadow-medium transition-all hover:scale-105 hover:shadow-strong"
            >
              <Send className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};