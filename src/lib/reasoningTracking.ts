import { ReasoningStep } from '../components/ReasoningPanel';

// Counter to ensure unique IDs even within the same millisecond
let idCounter = 0;

/**
 * Generate a unique ID with timestamp and counter
 */
function generateUniqueId(prefix: string): string {
  idCounter++;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

/**
 * Create a reasoning step for classification
 */
export function createClassificationStep(
  userMessage: string,
  classification: 'BUILD' | 'CONVERSATION'
): ReasoningStep {
  return {
    id: generateUniqueId('classification'),
    timestamp: Date.now(),
    type: 'classification',
    title: `Classified as ${classification}`,
    content: `User message: "${userMessage}"\n\nClassification: ${classification}\n\n${
      classification === 'BUILD'
        ? 'Detected BUILD keywords: create, add, fix, change, etc.\nWill use tools immediately to implement the request.'
        : 'Detected CONVERSATION keywords or ambiguous request.\nWill respond with explanation and guidance.'
    }`,
    metadata: {
      userMessage,
      classification,
    },
  };
}

/**
 * Create a reasoning step for tool calls
 */
export function createToolCallStep(
  toolName: string,
  args: Record<string, any>,
  startTime: number
): ReasoningStep {
  const duration = Date.now() - startTime;
  
  return {
    id: generateUniqueId(`tool-${toolName}`),
    timestamp: Date.now(),
    type: 'tool_call',
    title: `Tool: ${toolName}`,
    content: `Executing tool: ${toolName}\n\nArguments:\n${JSON.stringify(args, null, 2)}`,
    metadata: {
      toolName,
      args,
      duration,
    },
  };
}

/**
 * Create a reasoning step for thinking
 */
export function createThinkingStep(thought: string): ReasoningStep {
  return {
    id: generateUniqueId('think'),
    timestamp: Date.now(),
    type: 'thinking',
    title: 'AI Thinking',
    content: thought,
  };
}

/**
 * Create a reasoning step for decisions
 */
export function createDecisionStep(
  title: string,
  decision: string,
  metadata?: Record<string, any>
): ReasoningStep {
  return {
    id: generateUniqueId('decision'),
    timestamp: Date.now(),
    type: 'decision',
    title,
    content: decision,
    metadata,
  };
}

/**
 * Create a reasoning step for errors
 */
export function createErrorStep(
  error: string,
  metadata?: Record<string, any>
): ReasoningStep {
  return {
    id: generateUniqueId('error'),
    timestamp: Date.now(),
    type: 'error',
    title: 'Error Encountered',
    content: error,
    metadata,
  };
}

/**
 * Classify user message
 */
export function classifyMessage(message: string): 'BUILD' | 'CONVERSATION' {
  const buildKeywords = [
    'create', 'add', 'fix', 'change', 'update', 'implement',
    'delete', 'remove', 'modify', 'make', 'build', 'generate',
    'refactor', 'improve', 'enhance', 'optimize'
  ];

  const conversationKeywords = [
    'how', 'what', 'why', 'when', 'where', 'who',
    'explain', 'tell me', 'should i', 'can you explain'
  ];

  const lowerMessage = message.toLowerCase();

  // Check for BUILD keywords
  const hasBuildKeyword = buildKeywords.some(keyword => 
    lowerMessage.includes(keyword)
  );

  // Check for CONVERSATION keywords
  const hasConversationKeyword = conversationKeywords.some(keyword =>
    lowerMessage.includes(keyword)
  );

  // If both or neither, default based on structure
  if (hasBuildKeyword && !hasConversationKeyword) {
    return 'BUILD';
  }

  if (hasConversationKeyword && !hasBuildKeyword) {
    return 'CONVERSATION';
  }

  // Ambiguous - default to CONVERSATION (safer)
  return 'CONVERSATION';
}
