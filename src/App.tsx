import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Loader2,
  Send,
  FileDown,
  FileText,
  Trash2,
  MessageSquare,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

//gemini
import { GoogleGenAI } from "@google/genai";

export default function Chat() {
  const [summary, setSummary] = useState<string | null>(null);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [activeTab, setActiveTab] = useState("chat");
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<{ role: string; content: string }[]>(
    [
      {
        role: "user",
        content: "you name is BotMate, you are a chat assistant.",
      },
    ]
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");

  useEffect(() => {
    const container = scrollRef.current;
    if (container) {
      container.style.scrollBehavior = "smooth";
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  const handleExportPDF = () => {
    const doc = new jsPDF();

    // Add title
    doc.setFontSize(18);
    doc.text("Chat Conversation", 20, 20);

    // Add messages
    doc.setFontSize(12);
    let yPosition = 30;

    messages.forEach((message) => {
      const role = message.role === "user" ? "User" : "AI";
      const text = `${role}: ${message.content}`;

      // Split long text into multiple lines
      const textLines = doc.splitTextToSize(text, 170);

      doc.text(textLines, 20, yPosition);
      yPosition += 10 * textLines.length;

      // Add some space between messages
      yPosition += 5;

      // If we're near the bottom of the page, add a new page
      if (yPosition > 270) {
        doc.addPage();
        yPosition = 20;
      }
    });

    // Save the PDF
    doc.save("chat-conversation.pdf");
  };

  const handleSummarize = async () => {
    if (messages.length === 0) return;

    setIsSummarizing(true);

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: JSON.stringify({ messages }),
      });

      const message = response.text;
      if (message) {
        setSummary(message);
      } else {
        setSummary("Sorry, I couldn't generate a response.");
      }
      setActiveTab("summary");
    } catch (err) {
      console.error("Gemini API error:", err);
      setSummary("Sorry, I couldn't generate a response.");
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleClearAll = () => {
    setMessages([]);
    setSummary(null);
    setActiveTab("chat");
  };

  const getRandomGradient = (role: string) => {
    if (role === "user") {
      return "bg-gradient-to-r from-purple-500 to-indigo-600";
    } else {
      const gradients = [
        "bg-gradient-to-r from-emerald-400 to-teal-500",
        "bg-gradient-to-r from-cyan-400 to-blue-500",
        "bg-gradient-to-r from-green-400 to-emerald-500",
      ];
      // Use a deterministic selection based on message content length
      return gradients[messages.length % gradients.length];
    }
  };

  const ai = new GoogleGenAI({
    apiKey: "AIzaSyDRQOY7DPlXF5xNuHrRrEB5BOyNWrNuvG0",
  });

  const addConversation = (role: string, content: string) => {
    setMessages((prev) => [...prev, { role, content }]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setIsLoading(true);
    addConversation("user", input);
    setInput("");

    const context: any[] = [];

    // Recent conversation with labels
    const recent = messages.slice(-6).map((msg) => {
      const isUser = msg.role === "Me";
      return {
        role: isUser ? "user" : "model",
        parts: [{ text: ` ${msg.content}` }],
      };
    });

    context.push(...recent);

    // Add new prompt
    context.push({
      role: "user",
      parts: [{ text: `user: ${input}` }],
    });

    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.0-flash",
        contents: context,
      });

      const message = response.text;
      if (message) {
        setIsLoading(false);
        addConversation("model", message);
      } else {
        setIsLoading(false);
        addConversation("model", "Sorry, I couldn't generate a response.");
      }
    } catch (err) {
      setIsLoading(false);
      console.error("Gemini API error:", err);
      addConversation(
        "model",
        "Something went wrong while generating the response."
      );
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-4 bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      <Card className="w-full max-w-3xl shadow-xl border-0 backdrop-blur-sm bg-white/80">
        <CardHeader className="border-b bg-white/90 rounded-t-lg backdrop-blur-md">
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl font-medium bg-gradient-to-r from-purple-600 to-indigo-600 text-transparent bg-clip-text">
              BotMate
            </CardTitle>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportPDF}
                disabled={messages.length === 0}
                className="flex gap-1 items-center border-indigo-200 hover:bg-indigo-100 hover:text-indigo-700 transition-all"
              >
                <FileDown className="h-4 w-4" />
                Export PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSummarize}
                disabled={messages.length === 0 || isSummarizing}
                className="flex gap-1 items-center border-emerald-200 hover:bg-emerald-100 hover:text-emerald-700 transition-all"
              >
                {isSummarizing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="h-4 w-4" />
                )}
                Summarize
              </Button>

              <Button
                onClick={() => handleClearAll()}
                variant="outline"
                size="sm"
                disabled={messages.length === 0}
                className="flex gap-1 items-center border-rose-200 hover:bg-rose-100 hover:text-rose-700 transition-all"
              >
                <Trash2 className="h-4 w-4" />
                Clear All
              </Button>
            </div>
          </div>
        </CardHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid grid-cols-2 mx-4 mt-2 bg-gray-100/80 backdrop-blur-sm">
            <TabsTrigger
              value="chat"
              className="data-[state=active]:bg-white data-[state=active]:text-indigo-700 data-[state=active]:shadow-md transition-all"
            >
              <MessageSquare className="h-4 w-4 mr-2" />
              Chat
            </TabsTrigger>
            <TabsTrigger
              value="summary"
              disabled={!summary}
              className="data-[state=active]:bg-white data-[state=active]:text-emerald-700 data-[state=active]:shadow-md transition-all"
            >
              <FileText className="h-4 w-4 mr-2" />
              Summary
            </TabsTrigger>
          </TabsList>

          <TabsContent  value="chat" className="m-0">
            <CardContent ref={scrollRef} className="h-[60vh] overflow-y-auto p-4 space-y-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400 space-y-3">
                  <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center">
                    <MessageSquare className="h-8 w-8 text-indigo-400" />
                  </div>
                  <p>Start a conversation with the AI assistant</p>
                </div>
              ) : (
                messages.map((m, index) => (
                  <div
                    key={index}
                    className={`${
                      m.role === "user" &&
                      m.content ==
                        "you name is BotMate, you are a chat assistant."
                        ? "hidden"
                        : "flex"
                    } ${m.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`flex gap-3 max-w-[80%] ${
                        m.role === "user" ? "flex-row-reverse" : ""
                      }`}
                    >
                      <Avatar
                        className={`h-8 w-8 ${
                          m.role === "user" ? "bg-purple-500" : "bg-emerald-500"
                        } shadow-md`}
                      >
                        <AvatarFallback>
                          {m.role === "user" ? "U" : "AI"}
                        </AvatarFallback>
                      </Avatar>
                      <div
                        className={`p-3 rounded-lg max-w-[85%] shadow-md ${
                          m.role === "user"
                            ? `${getRandomGradient(
                                m.role
                              )} text-white rounded-tr-none`
                            : `${getRandomGradient(
                                m.role
                              )} text-white rounded-tl-none`
                        } transition-all hover:shadow-lg`}
                      >
                        {/* <TypingAnimation fullText={m.content} />   */}
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                          {m.content}
                        </ReactMarkdown>
                      </div>
                    </div>
                  </div>
                ))
              )}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="flex gap-3 max-w-[80%]">
                    <Avatar className="h-8 w-8 bg-emerald-500 shadow-md">
                      <AvatarFallback>AI</AvatarFallback>
                    </Avatar>
                    <div className="p-3 rounded-lg bg-gradient-to-r from-emerald-400 to-teal-500 text-white rounded-tl-none shadow-md">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </TabsContent>

          <TabsContent value="summary" className="m-0">
            <CardContent className="h-[60vh] max-w-[85%] overflow-y-auto p-4">
              {summary && (
                <div className="p-6 rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 shadow-md backdrop-blur-sm">
                  <h3 className="font-medium mb-2 text-emerald-700">
                    Conversation Summary
                  </h3>
                  {/* <p className="text-gray-700"> */}
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {summary}
                  </ReactMarkdown>
                  {/* </p> */}
                </div>
              )}
            </CardContent>
          </TabsContent>
        </Tabs>

        <CardFooter className="border-t p-4 bg-white/90 rounded-b-lg backdrop-blur-md">
          <form onSubmit={handleSubmit} className="flex w-full space-x-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Type your message..."
              className="flex-grow border-gray-200 focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50 shadow-sm"
              disabled={isLoading}
            />
            <Button
              type="submit"
              disabled={isLoading || !input.trim()}
              className="bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 shadow-md transition-all"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </CardFooter>
      </Card>
    </div>
  );
}
