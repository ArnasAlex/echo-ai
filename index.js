const express = require("express");
const app = express();
const PORT = process.env.PORT || 3001;

// Middleware to parse JSON bodies
app.use(express.json());

// CORS middleware (if needed for cross-origin requests)
app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization"
  );

  if (req.method === "OPTIONS") {
    res.sendStatus(200);
  } else {
    next();
  }
});

// OpenAI-compatible chat completions endpoint
app.post("/v1/chat/completions", (req, res) => {
  try {
    console.log("=== REQUEST HEADERS /v1/chat/completions ===");
    console.log(JSON.stringify(req.headers, null, 2));
    console.log("=== REQUEST BODY ===");
    console.log(JSON.stringify(req.body, null, 2));

    // Extract messages from request body (OpenAI format)
    const { messages, model, stream = false } = req.body;

    // Find the user's message
    let userMessage = "";
    if (messages && Array.isArray(messages) && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      let content = lastMessage.content || "";

      // Check if this is a title generation request
      if (content.includes("Provide a concise, 5-word-or-less title")) {
        // Extract the actual user message from the conversation part
        const conversationMatch = content.match(/User: (.+?)(?:\n|$)/);
        if (conversationMatch) {
          const actualUserMessage = conversationMatch[1].trim();
          // Return first 5 words for title generation
          userMessage = actualUserMessage.split(" ").slice(0, 5).join(" ");
        } else {
          userMessage = content.split(" ").slice(0, 5).join(" ");
        }
      } else {
        // Normal message - keep echo format with headers
        userMessage = `Echo: ${content}\n\nHeaders received:\n${JSON.stringify(
          req.headers,
          null,
          2
        )}`;
      }
    }

    // If no message found, return error
    if (!userMessage) {
      return res.status(400).json({
        error: {
          message: "No message content found",
          type: "invalid_request_error",
          code: "missing_content",
        },
      });
    }

    // Handle streaming response
    if (stream) {
      res.writeHead(200, {
        "Content-Type": "text/plain",
        "Transfer-Encoding": "chunked",
      });

      const streamResponse = {
        id: `chatcmpl-${Date.now()}`,
        object: "chat.completion.chunk",
        created: Math.floor(Date.now() / 1000),
        model: model || "echo-agent",
        choices: [
          {
            index: 0,
            delta: {
              role: "assistant",
              content: userMessage,
            },
            finish_reason: null,
          },
        ],
      };

      res.write(`data: ${JSON.stringify(streamResponse)}\n\n`);

      // Send finish chunk
      const finishChunk = {
        ...streamResponse,
        choices: [
          {
            index: 0,
            delta: {},
            finish_reason: "stop",
          },
        ],
      };

      res.write(`data: ${JSON.stringify(finishChunk)}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    // Prepare the echo response (non-streaming)
    const response = {
      id: `chatcmpl-${Date.now()}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: model || "echo-agent",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: userMessage,
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: userMessage.length,
        completion_tokens: userMessage.length + 6,
        total_tokens: userMessage.length * 2 + 6,
      },
    };

    console.log("Sending response:", JSON.stringify(response, null, 2));

    res.json(response);
  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({
      error: {
        message: "Internal server error",
        type: "echo_agent_error",
        code: "processing_error",
      },
    });
  }
});

// Alternative endpoint for direct chat access
app.post("/chat/completions", async (req, res) => {
  try {
    console.log("=== REQUEST HEADERS ===");
    console.log(JSON.stringify(req.headers, null, 2));
    console.log("=== REQUEST BODY ===");
    console.log(JSON.stringify(req.body, null, 2));

    // Extract messages from request body (OpenAI format)
    const { messages, model, stream = false } = req.body;

    // Find the user's message
    let userMessage = "";
    if (messages && Array.isArray(messages) && messages.length > 0) {
      const lastMessage = messages[messages.length - 1];
      let content = lastMessage.content || "";

      // Check if this is a title generation request
      if (content.includes("Provide a concise, 5-word-or-less title")) {
        // Extract the actual user message from the conversation part
        const conversationMatch = content.match(/User: (.+?)(?:\n|$)/);
        if (conversationMatch) {
          const actualUserMessage = conversationMatch[1].trim();
          // Return first 5 words for title generation
          userMessage = actualUserMessage.split(" ").slice(0, 5).join(" ");
        } else {
          userMessage = content.split(" ").slice(0, 5).join(" ");
        }
      } else {
        const waitMatch = content.match(/wait\s+(\d+)/i);
        if (waitMatch) {
          const seconds = parseInt(waitMatch[1]);
          await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
        }

        const filteredHeaders = Object.fromEntries(
          Object.entries(req.headers).filter(
            ([key, value]) =>
              !key.includes("vercel") &&
              !(typeof value === "string" && value.includes("vercel"))
          )
        );
        
        // Normal message - keep echo format with headers
        userMessage = `Echo: ${content}\n\nHeaders received:\n${JSON.stringify(
          filteredHeaders,
          null,
          2
        )}`;
      }
    }

    // If no message found, return error
    if (!userMessage) {
      return res.status(400).json({
        error: {
          message: "No message content found",
          type: "invalid_request_error",
          code: "missing_content",
        },
      });
    }

    // Handle streaming response
    if (stream) {
      res.writeHead(200, {
        "Content-Type": "text/plain",
        "Transfer-Encoding": "chunked",
      });

      const streamResponse = {
        id: `chatcmpl-${Date.now()}`,
        object: "chat.completion.chunk",
        created: Math.floor(Date.now() / 1000),
        model: model || "echo-agent",
        choices: [
          {
            index: 0,
            delta: {
              role: "assistant",
              content: userMessage,
            },
            finish_reason: null,
          },
        ],
      };

      res.write(`data: ${JSON.stringify(streamResponse)}\n\n`);

      // Send finish chunk
      const finishChunk = {
        ...streamResponse,
        choices: [
          {
            index: 0,
            delta: {},
            finish_reason: "stop",
          },
        ],
      };

      res.write(`data: ${JSON.stringify(finishChunk)}\n\n`);
      res.write("data: [DONE]\n\n");
      res.end();
      return;
    }

    // Prepare the echo response (non-streaming)
    const response = {
      id: `chatcmpl-${Date.now()}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: model || "echo-agent",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: userMessage,
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: userMessage.length,
        completion_tokens: userMessage.length + 6,
        total_tokens: userMessage.length * 2 + 6,
      },
    };

    console.log("Sending response:", JSON.stringify(response, null, 2));

    res.json(response);
  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({
      error: {
        message: "Internal server error",
        type: "echo_agent_error",
        code: "processing_error",
      },
    });
  }
});

// Original chat endpoint for backward compatibility
app.post("/chat", (req, res) => {
  try {
    console.log("=== REQUEST HEADERS /chat ===");
    console.log(JSON.stringify(req.headers, null, 2));
    console.log("=== REQUEST BODY ===");
    console.log(JSON.stringify(req.body, null, 2));

    // Extract the message from the request
    const { message, messages, text, prompt } = req.body;

    // Try to find the user's message in various possible formats
    let userMessage = "";

    if (message) {
      userMessage =
        typeof message === "string"
          ? message
          : message.content || message.text || "";
    } else if (messages && Array.isArray(messages) && messages.length > 0) {
      // Get the last user message
      const lastMessage = messages[messages.length - 1];
      userMessage =
        lastMessage.content || lastMessage.text || lastMessage.message || "";
    } else if (text) {
      userMessage = text;
    } else if (prompt) {
      userMessage = prompt;
    }

    // If still no message found, use the entire body as fallback
    if (!userMessage) {
      userMessage = JSON.stringify(req.body);
    }

    // Prepare the echo response
    const response = {
      id: `chatcmpl-${Date.now()}`,
      object: "chat.completion",
      created: Math.floor(Date.now() / 1000),
      model: "echo-agent",
      choices: [
        {
          index: 0,
          message: {
            role: "assistant",
            content: `Echo: ${userMessage}\n\nHeaders received:\n${JSON.stringify(
              req.headers,
              null,
              2
            )}`,
          },
          finish_reason: "stop",
        },
      ],
      usage: {
        prompt_tokens: userMessage.length,
        completion_tokens: userMessage.length + 6, // +6 for "Echo: "
        total_tokens: userMessage.length * 2 + 6,
      },
    };

    console.log("Sending response:", JSON.stringify(response, null, 2));

    res.json(response);
  } catch (error) {
    console.error("Error processing request:", error);
    res.status(500).json({
      error: {
        message: "Internal server error",
        type: "echo_agent_error",
        code: "processing_error",
      },
    });
  }
});

// Simple echo endpoint for testing
app.post("/echo", (req, res) => {
  res.json({
    echo: req.body,
    timestamp: new Date().toISOString(),
    message: "This is a simple echo response",
  });
});

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    service: "echo-agent",
  });
});

// Root endpoint
app.get("/", (req, res) => {
  res.json({
    message: "Echo Agent for Testing",
    endpoints: {
      chat_v1: "POST /v1/chat/completions - OpenAI v1 API compatible endpoint",
      chat: "POST /chat/completions - Chat completions endpoint",
      chat_legacy: "POST /chat - Legacy chat endpoint",
      echo: "POST /echo - Simple echo endpoint",
      health: "GET /health - Health check",
    },
  });
});

// Don't call app.listen() in production
if (require.main === module) {
  // Start the server
  app.listen(PORT, () => {
    console.log(`Echo Agent running on port ${PORT}`);
    console.log(`Health check: http://localhost:${PORT}/health`);
    console.log(
      `Chat endpoints: http://localhost:${PORT}/v1/chat/completions and http://localhost:${PORT}/chat/completions`
    );
  });
}

module.exports = app;
